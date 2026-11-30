import standardizeDirection from './standardizeDirection.cjs';

const PAGE_SIZE = 100;
const POINT_REGEX = /POINT\s*\(\s*([-\d.]+)\s+([-\d.]+)\s*\)/i;
const CARDINAL_REGEX = /^(?:N|S|E|W|NE|NW|SE|SW)$/;

let allCamerasPromise = null;

class Camera {
	constructor ( cam, img, latitude, longitude ) {
		this.description = ( cam.location ?? '' ).trim();
		if ( cam.direction ) {
			const dir = standardizeDirection( cam.direction.replace( /bound$/i, '' ) );
			if ( CARDINAL_REGEX.test( dir ) ) {
				this.direction = dir;
			}
		}

		this.latitude = latitude;
		this.longitude = longitude;

		if ( img.videoUrl ) {
			if ( img.videoUrl.endsWith( '8' ) ) {
				this.format = 'M3U8';
			} else {
				this.format = 'M3U9';
			}

			this.url = img.videoUrl;
			this.encoding = 'H.264';
		} else {
			this.url = `https://newengland511.org${img.imageUrl}`;
			this.encoding = 'JPEG';
			this.format = 'IMAGE_STREAM';
			if ( typeof img.refreshRateMs === 'number' ) {
				this.updateRate = img.refreshRateMs;
			}
		}

		if ( img.disabled || img.blocked ) {
			this.markedForReview = true;
		}
	}
}

function buildPageUrl ( start ) {
	const query = JSON.stringify({
		columns: [
			{ data: null, name: '' },
			{ name: 'sortId', s: true },
			{ name: 'roadway', s: true },
			{ data: 3, name: '' }
		],
		order: [
			{ column: 1, dir: 'asc' },
			{ column: 2, dir: 'asc' }
		],
		start,
		length: PAGE_SIZE,
		search: { value: '' }
	});

	return `https://newengland511.org/List/GetData/Cameras?query=${encodeURIComponent( query )}&lang=en-US`;
}

async function fetchAllCameras () {
	if ( allCamerasPromise !== null ) {
		return allCamerasPromise;
	}

	allCamerasPromise = ( async () => {
		const all = [];
		let start = 0;

		let hasMore = true;

		while ( hasMore ) {
			const res = await fetch( buildPageUrl( start ) );
			const page = await res.json();
			const rows = page.data ?? [];
			all.push( ...rows );
			start += rows.length;

			if ( rows.length === 0 || all.length >= page.recordsTotal ) {
				hasMore = false;
			}
		}

		return all;
	})();

	return allCamerasPromise;
}

export async function compileState ( stateName ) {
	const data = await fetchAllCameras();
	const cameras = {};

	for ( const cam of data ) {
		if ( cam.state !== stateName ) {
			continue;
		}

		const wkt = cam.latLng?.geography?.wellKnownText;
		const match = typeof wkt === 'string' ? wkt.match( POINT_REGEX ) : null;
		if ( match === null ) {
			continue;
		}

		const longitude = parseFloat( match[1] );
		const latitude = parseFloat( match[2] );
		if ( Number.isNaN( latitude ) || Number.isNaN( longitude ) ) {
			continue;
		}

		const county = cam.county ?? 'other';
		for ( const img of cam.images ?? [] ) {
			if ( !img.imageUrl && !img.videoUrl ) {
				continue;
			}

			if ( county in cameras === false ) {
				cameras[county] = [];
			}

			cameras[county].push( new Camera( cam, img, latitude, longitude ) );
		}
	}

	return cameras;
}