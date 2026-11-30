class Camera {
	constructor ( cam ) {
		this.description = cam.location.trim();
		this.latitude = parseFloat( cam.y );
		this.longitude = parseFloat( cam.x );
		this.url = cam.html.trim();
		this.encoding = 'H.264';
		this.format = 'M3U8';
		if ( !this.url.endsWith( '.m3u8' ) ) {
			this.markedForReview = true;
		}
	}
}

async function compile ( fetchinit ) {
	const data = await ( await fetch( 'https://traveler.modot.org/timconfig/feed/desktop/StreamingCams2.json', fetchinit ) ).json();
	const cameras = { other: [] };

	for ( const cam of data ) {
		if ( !cam.html || !cam.location || Number.isNaN( parseFloat( cam.y ) ) || Number.isNaN( parseFloat( cam.x ) ) ) {
			continue;
		}

		cameras.other.push( new Camera( cam ) );
	}

	return cameras;
}

export default [ 'Missouri', compile ];