import standardizeDirection from '../utils/standardizeDirection.cjs';

const PAGE_SIZE = 100;
const BATCH_SIZE = 10;

function buildQueryUrl ( start, length ) {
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
		length,
		search: { value: '' }
	});

	return `https://fl511.com/List/GetData/Cameras?query=${encodeURIComponent( query )}&lang=en-US`;
}

class Camera {
	constructor ( cam, img, latitude, longitude ) {
		this.description = ( img.description || cam.location || '' ).trim();
		if ( cam.direction ) {
			const direction = standardizeDirection( cam.direction.replace( /bound/gi, '' ) );
			if ( /^[NSEW]{1,2}$/.test( direction ) ) {
				this.direction = direction;
			}
		}

		this.latitude = latitude;
		this.longitude = longitude;
		this.url = img.imageUrl.startsWith( 'http' ) ? img.imageUrl : `https://fl511.com${img.imageUrl}`;
		this.encoding = 'JPEG';
		this.format = 'IMAGE_STREAM';

		if ( img.disabled || img.blocked ) {
			this.markedForReview = true;
		}
	}
}

async function fetchPage ( start, length, fetchinit ) {
	const response = await fetch( buildQueryUrl( start, length ), fetchinit );
	if ( !response.ok ) {
		throw new Error( `FL511 request failed with status ${response.status} at start=${start}` );
	}

	return response.json();
}

async function compile ( fetchinit ) {
	const firstPage = await fetchPage( 0, PAGE_SIZE, fetchinit );
	const allCameras = [ ...( firstPage.data ?? [] ) ];
	const pageSize = allCameras.length;
	const total = firstPage.recordsTotal ?? pageSize;

	if ( pageSize > 0 && total > pageSize ) {
		const starts = [];
		for ( let start = pageSize; start < total; start += pageSize ) {
			starts.push( start );
		}

		for ( let i = 0; i < starts.length; i += BATCH_SIZE ) {
			const batch = starts.slice( i, i + BATCH_SIZE );
			const pages = await Promise.all(
				batch.map( ( start ) => fetchPage( start, pageSize, fetchinit ) )
			);

			for ( const page of pages ) {
				if ( Array.isArray( page.data ) ) {
					allCameras.push( ...page.data );
				}
			}
		}
	}

	const cameras = {};
	for ( const cam of allCameras ) {
		const wkt = cam.latLng?.geography?.wellKnownText;
		const match = wkt?.match( /POINT\s*\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)/i );
		if ( !match ) {
			continue;
		}

		const longitude = parseFloat( match[1] );
		const latitude = parseFloat( match[2] );
		if ( Number.isNaN( latitude ) || Number.isNaN( longitude ) ) {
			continue;
		}

		const county = ( cam.county && cam.county.trim() ) ? cam.county.trim() : 'other';
		if ( county in cameras === false ) {
			cameras[county] = [];
		}

		for ( const img of ( cam.images ?? [] ) ) {
			if ( !img.imageUrl ) {
				continue;
			}

			cameras[county].push( new Camera( cam, img, latitude, longitude ) );
		}
	}

	return cameras;
}

export default [ 'Florida', compile ];