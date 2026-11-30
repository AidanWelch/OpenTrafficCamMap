class Camera {
	constructor ( cam ) {
		this.description = cam.attributes.title.trim();
		this.latitude = cam.attributes.latitude;
		this.longitude = cam.attributes.longitude;
		this.url = `https://tripcheck.com/RoadCams/cams/${encodeURIComponent( cam.attributes.filename )}`;
		this.encoding = 'JPEG';
		this.format = 'IMAGE_STREAM';
	}
}

async function compile ( fetchinit ) {
	const data = await ( await fetch( 'https://www.tripcheck.com/Scripts/map/data/cctvinventory.js', fetchinit ) ).json();
	const cameras = { other: [] };

	for ( const cam of data.features ) {
		if ( !cam.attributes || !cam.attributes.title || !cam.attributes.filename || typeof cam.attributes.latitude !== 'number' || typeof cam.attributes.longitude !== 'number' || Number.isNaN( cam.attributes.latitude ) || Number.isNaN( cam.attributes.longitude ) ) {
			continue;
		}

		cameras.other.push( new Camera( cam ) );
	}

	return cameras;
}

export default [ 'Oregon', compile ];