class Camera {
	constructor ( cam, url ) {
		this.description = cam.title.trim();
		this.latitude = parseFloat( cam.latitude );
		this.longitude = parseFloat( cam.longitude );
		const trimmedUrl = url.trim();
		this.url = /^https?:\/\//i.test( trimmedUrl ) ? trimmedUrl : `https://${trimmedUrl.replace( /^\/+/, '' )}`;
		this.encoding = 'JPEG';
		this.format = 'IMAGE_STREAM';
	}
}

async function fetchCameraInfo ( id, fetchinit ) {
	const url = `https://mdotjboss.state.mi.us/MiDrive/camera/getCameraInformation/${id}`;
	for ( let attempt = 0; attempt < 2; attempt++ ) {
		try {
			const res = await fetch( url, fetchinit );
			if ( !res.ok ) {
				return null;
			}

			return await res.json();
		} catch {
			// retry once on transient network error
		}
	}

	return null;
}

async function compile ( fetchinit ) {
	const data = await ( await fetch( 'https://mdotjboss.state.mi.us/MiDrive/camera/AllForMap', fetchinit ) ).json();
	const cameras = { other: [] };
	const batchSize = 10;

	for ( let i = 0; i < data.length; i += batchSize ) {
		const batch = data.slice( i, i + batchSize );
		const batchResults = await Promise.all( batch.map( async ( cam ) => {
			const info = await fetchCameraInfo( cam.id, fetchinit );
			if ( !info || !info.link || typeof info.link !== 'string' || info.link.trim().length === 0 ) {
				return null;
			}

			const latitude = parseFloat( cam.latitude );
			const longitude = parseFloat( cam.longitude );
			if ( Number.isNaN( latitude ) || Number.isNaN( longitude ) ) {
				return null;
			}

			return new Camera( cam, info.link );
		}) );

		for ( const camera of batchResults ) {
			if ( camera !== null ) {
				cameras.other.push( camera );
			}
		}
	}

	return cameras;
}

export default [ 'Michigan', compile ];