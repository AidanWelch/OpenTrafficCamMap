class Camera {
	constructor ( view, coordinates, fallbackDescription ) {
		this.description = ( view.title || fallbackDescription ).trim();
		this.longitude = coordinates[0];
		this.latitude = coordinates[1];
		const videoSrc = view.category === 'VIDEO' && view.sources?.length > 0 ? view.sources[0].src : null;
		if ( videoSrc && !videoSrc.includes( 'token=' ) ) {
			this.url = videoSrc;
			this.encoding = 'H.264';
			this.format = 'M3U8';
		} else {
			this.url = view.url.replace( /\?\d+$/, '' );
			this.encoding = 'JPEG';
			this.format = 'IMAGE_STREAM';
		}
	}
}

async function compile ( fetchinit = {}) {
	const query = [
		{
			query: 'query MapFeatures($input: MapFeaturesArgs!) { mapFeaturesQuery(input: $input) { mapFeatures { bbox tooltip uri features { id geometry properties } __typename ... on Camera { views(limit: 10000) { uri ... on CameraView { title category uri url sources { type src } } category } } } error { message type } } }',
			variables: {
				input: {
					north: 40.5,
					south: 36.5,
					east: -94.0,
					west: -102.5,
					zoom: 20,
					layerSlugs: [
						'normalCameras'
					]
				}
			}
		}
	];

	const options = {
		...fetchinit,
		method: 'POST',
		headers: {
			...fetchinit.headers,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify( query )
	};

	const [ { data } ] = await ( await fetch( 'https://kandrive.gov/api/graphql', options ) ).json();
	const cameras = [];

	for ( const camGroup of data.mapFeaturesQuery.mapFeatures ) {
		if ( camGroup.__typename !== 'Camera' || !camGroup.views ) {
			continue;
		}

		const coordinates = camGroup.features?.[0]?.geometry?.coordinates ?? [ camGroup.bbox[0], camGroup.bbox[1] ];
		for ( const view of camGroup.views ) {
			const videoSrc = view.category === 'VIDEO' && view.sources?.length > 0 ? view.sources[0].src : null;
			const hasUsableVideo = videoSrc && !videoSrc.includes( 'token=' );
			if ( !hasUsableVideo && !view.url ) {
				continue;
			}

			cameras.push( new Camera( view, coordinates, camGroup.tooltip ) );
		}
	}

	return { other: cameras };
}

export default [ 'Kansas', compile ];