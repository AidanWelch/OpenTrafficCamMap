class Camera {
	constructor ( cam ) {
		this.description = cam.description;
		this.latitude = cam.location.coordinates[0].lat;
		this.longitude = cam.location.coordinates[0].lng;
		if ( cam.httpsVideoUrl !== null ) {
			this.url = cam.httpsVideoUrl;
			this.encoding = 'H.264';
			this.format = 'M3U8';
		} else {
			this.url = cam.thumbnailUrl;
			this.encoding = 'PNG';
			this.format = 'IMAGE_STREAM';
		}
	}
}

async function compile ( ) {
	const data = await ( await fetch( 'https://www.tdot.tn.gov/opendata/api/public/RoadwayCameras', { headers: { 'Apikey': '8d3b7a82635d476795c09b2c41facc60' } }) ).json();
	const cameras = {};

	for ( const cam of data ) {
		if ( cam.active !== 'true' ) {
			continue;
		}

		const county = cam.county ?? 'other';
		if ( county in cameras === false ) {
			cameras[county] = [];
		}

		cameras[county].push( new Camera( cam ) );
	}

	return cameras;
}

export default [ 'Tennessee', compile ];