class Camera {
	constructor ( cam ) {
		this.description = cam.title.trim();
		this.latitude = cam.lat;
		this.longitude = cam.lon;
		this.url = cam.snapshotFile;
		this.encoding = 'JPEG';
		this.format = 'IMAGE_STREAM';
		if ( !cam.enabled ) {
			this.markedForReview = true;
		}
	}
}

async function compile ( fetchinit ) {
	const data = await ( await fetch( 'https://servicev4.nmroads.com/RealMapWAR/GetCameraInfo', fetchinit ) ).json();
	const cameras = {};
	for ( const cam of data.cameraInfo ) {
		const county = cam.grouping || 'other';
		if ( county in cameras === false ) {
			cameras[county] = [];
		}

		cameras[county].push( new Camera( cam ) );
	}

	return cameras;
}

export default [ 'New Mexico', compile ];