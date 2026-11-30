import standardizeDirection from '../utils/standardizeDirection.cjs';

class Camera {
	constructor ( cam, img, latitude, longitude ) {
		this.description = cam.location.trim();
		this.latitude = latitude;
		this.longitude = longitude;

		if ( cam.direction && cam.direction !== 'Unknown' ) {
			const dir = standardizeDirection( cam.direction.replace( /bound$/i, '' ) );
			if ( dir.length <= 2 ) {
				this.direction = dir;
			}
		}

		if ( img.disabled || img.blocked ) {
			this.markedForReview = true;
		}

		if ( !img.videoUrl || img.videoDisabled ) {
			this.url = 'https://www.511la.org' + img.imageUrl;
			this.encoding = 'JPEG';
			this.format = 'IMAGE_STREAM';
			return;
		}

		this.url = img.videoUrl;
		const lowerUrl = img.videoUrl.toLowerCase();
		if ( lowerUrl.endsWith( '.m3u8' ) ) {
			this.encoding = 'H.264';
			this.format = 'M3U8';
		} else if ( lowerUrl.endsWith( '.m3u9' ) ) {
			this.encoding = 'H.264';
			this.format = 'M3U9';
		} else {
			this.encoding = 'JPEG';
			this.format = 'IMAGE_STREAM';
		}
	}
}

async function compile ( fetchinit ) {
	const cameras = {};
	let start = 0;
	let total = Infinity;

	while ( start < total ) {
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
			length: 100,
			search: { value: '' }
		});
		const url = 'https://www.511la.org/List/GetData/Cameras?query=' + encodeURIComponent( query ) + '&lang=en-US';
		const data = await ( await fetch( url, fetchinit ) ).json();

		total = data.recordsTotal;
		if ( !data.data || data.data.length === 0 ) {
			break;
		}

		for ( const cam of data.data ) {
			const wkt = cam.latLng?.geography?.wellKnownText;
			const match = wkt?.match( /^POINT\s*\(\s*([-.\d]+)\s+([-.\d]+)\s*\)$/ );
			if ( !match || !cam.location || !cam.images ) {
				continue;
			}

			const longitude = parseFloat( match[1] );
			const latitude = parseFloat( match[2] );
			const county = cam.county || 'other';
			if ( county in cameras === false ) {
				cameras[county] = [];
			}

			for ( const img of cam.images ) {
				if ( !img.videoUrl && !img.imageUrl ) {
					continue;
				}

				cameras[county].push( new Camera( cam, img, latitude, longitude ) );
			}
		}

		start += data.data.length;
	}

	return cameras;
}

export default [ 'Louisiana', compile ];