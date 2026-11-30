class Camera {
	constructor ( cam ) {
		this.description = cam.description.trim();
		this.latitude = cam.lat;
		this.longitude = cam.lon;
		this.url = `https://${cam.cctvIp}/rtplive/${cam.id}/playlist.m3u8`;
		this.encoding = 'H.264';
		this.format = 'M3U8';
		if ( cam.opStatus !== 'OK' ) {
			this.markedForReview = true;
		}
	}
}

async function compile ( fetchinit ) {
	const data = await ( await fetch( 'https://chartexp1.sha.maryland.gov/CHARTExportClientService/getCameraMapDataJSON.do', fetchinit ) ).json();
	const cameras = {};

	for ( const cam of data.data ) {
		if ( !cam.cctvIp || !cam.id ) {
			continue;
		}

		const county = cam.cameraCategories?.[0] || 'other';
		if ( county in cameras === false ) {
			cameras[county] = [];
		}

		cameras[county].push( new Camera( cam ) );
	}

	return cameras;
}

export default [ 'Maryland', compile ];