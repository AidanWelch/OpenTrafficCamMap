import standardizeDirection from '../utils/standardizeDirection.cjs';

class Camera {
	constructor ( cam ) {
		this.description = cam.properties.CameraLocation.trim();
		if ( cam.properties.CameraDirection && cam.properties.CameraDirection.toUpperCase() !== 'NONE' ) {
			this.direction = standardizeDirection( cam.properties.CameraDirection );
		}

		this.latitude = cam.geometry.coordinates[1];
		this.longitude = cam.geometry.coordinates[0];
		this.url = cam.properties.SnapShot.replaceAll( '\\', '' ).trim();
		this.encoding = 'JPEG';
		this.format = 'IMAGE_STREAM';
		if ( cam.properties.TooOld === 'true' ) {
			this.markedForReview = true;
		}
	}
}

async function compile ( fetchinit ) {
	let data;
	for ( let attempt = 0; attempt < 3; attempt++ ) {
		const res = await fetch( 'https://opendata.arcgis.com/datasets/8a885da23dfb46caaa1827ad920fb5b1_0.geojson', fetchinit );
		data = await res.json();
		if ( Array.isArray( data.features ) ) {
			break;
		}

		await new Promise( resolve => setTimeout( resolve, 2000 ) );
	}

	const cameras = { other: [] };

	for ( const cam of data.features ) {
		if ( !cam.geometry || !Array.isArray( cam.geometry.coordinates ) || !cam.properties || !cam.properties.SnapShot || !cam.properties.CameraLocation ) {
			continue;
		}

		cameras.other.push( new Camera( cam ) );
	}

	return cameras;
}

export default [ 'Illinois', compile ];