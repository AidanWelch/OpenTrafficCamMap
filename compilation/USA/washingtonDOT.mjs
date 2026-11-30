import standardizeDirection from '../utils/standardizeDirection.cjs';

class Camera {
	constructor ( cam ) {
		this.description = cam.attributes.CameraTitle.trim();
		if ( cam.attributes.CompassDirection ) {
			const direction = standardizeDirection( cam.attributes.CompassDirection );
			if ( /^(?:[NS][EW]?|[EW])$/.test( direction ) ) {
				this.direction = direction;
			}
		}

		this.latitude = convertLatitude( cam.geometry.y );
		this.longitude = convertLongitude( cam.geometry.x );
		this.url = cam.attributes.ImageURL;
		this.encoding = 'JPEG';
		this.format = 'IMAGE_STREAM';
	}
}

async function compile ( fetchinit ) {
	const data = await ( await fetch( 'https://data.wsdot.wa.gov/travelcenter/Cameras.json', fetchinit ) ).json();
	const cameras = {};

	for ( const cam of data.features ) {
		if ( !cam.attributes?.ImageURL || !cam.geometry ) {
			continue;
		}

		let region = 'other';
		if ( cam.attributes.ImageURL.includes( 'images.wsdot.wa.gov' ) ) {
			const urlArr = cam.attributes.ImageURL.split( '/' );
			if ( urlArr[3] ) {
				region = urlArr[3].toLowerCase();
			}
		}

		if ( region in cameras === false ) {
			cameras[region] = [];
		}

		cameras[region].push( new Camera( cam ) );
	}

	return cameras;
}

function convertLongitude ( long3857 ) {
	const X = 20037508.34;
	return ( long3857 * 180 ) / X;
}

function convertLatitude ( lat3857 ) {
	const X = 20037508.34;
	let lat4326 = lat3857 / ( X / 180 );
	const exponent = ( Math.PI / 180 ) * lat4326;
	lat4326 = Math.atan( Math.exp( exponent ) );
	lat4326 = lat4326 / ( Math.PI / 360 );
	lat4326 = lat4326 - 90;
	return lat4326;
}

export default [ 'Washington', compile ];