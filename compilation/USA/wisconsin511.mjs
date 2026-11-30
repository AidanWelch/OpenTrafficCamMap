import standardizeDirection from '../utils/standardizeDirection.cjs';

class Camera {
	constructor ( cam, image, latitude, longitude ) {
		this.description = cam.location.trim();
		if ( cam.direction && cam.direction.toLowerCase() !== 'unknown' && cam.direction.toLowerCase() !== 'none' ) {
			this.direction = standardizeDirection( cam.direction );
		}

		this.latitude = latitude;
		this.longitude = longitude;

		if ( image.disabled || image.blocked ) {
			this.markedForReview = true;
		}

		if ( image.videoUrl && !image.videoDisabled && !image.isVideoAuthRequired ) {
			this.url = image.videoUrl;
			this.encoding = 'H.264';
			this.format = image.videoUrl.endsWith( '9' ) ? 'M3U9' : 'M3U8';
			return;
		}

		this.url = image.imageUrl.startsWith( 'http' ) ? image.imageUrl : `https://511wi.gov${image.imageUrl}`;
		this.encoding = 'JPEG';
		this.format = 'IMAGE_STREAM';
	}
}

async function compile ( fetchinit ) {
	const cameras = {};
	let start = 0;
	let total = Infinity;

	while ( start < total ) {
		const query = encodeURIComponent( JSON.stringify({
			columns: [
				{ data: null, name: '' },
				{ name: 'sortId', s: true },
				{ name: 'region', s: true },
				{ name: 'county', s: true },
				{ name: 'roadway', s: true },
				{ name: 'description1' },
				{ data: 6, name: '' }
			],
			order: [
				{ column: 1, dir: 'asc' },
				{ column: 4, dir: 'asc' }
			],
			start,
			length: 100,
			search: { value: '' }
		}) );
		const data = await ( await fetch( `https://511wi.gov/List/GetData/Cameras?query=${query}&lang=en`, fetchinit ) ).json();
		total = data.recordsTotal;

		if ( !data.data || data.data.length === 0 ) {
			break;
		}

		for ( const cam of data.data ) {
			if ( !cam.location || !cam.images || cam.images.length === 0 ) {
				continue;
			}

			const match = cam.latLng?.geography?.wellKnownText?.match( /POINT\s*\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)/ );
			if ( !match ) {
				continue;
			}

			const longitude = parseFloat( match[1] );
			const latitude = parseFloat( match[2] );
			const county = cam.county || 'other';
			if ( county in cameras === false ) {
				cameras[county] = [];
			}

			for ( const image of cam.images ) {
				if ( !image.videoUrl && !image.imageUrl ) {
					continue;
				}

				cameras[county].push( new Camera( cam, image, latitude, longitude ) );
			}
		}

		start += data.data.length;
	}

	return cameras;
}

export default [ 'Wisconsin', compile ];