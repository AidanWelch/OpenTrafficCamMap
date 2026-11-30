class Camera {
	constructor ( view, coordinates ) {
		this.description = view.title.trim();
		this.longitude = coordinates[0];
		this.latitude = coordinates[1];
		if ( view.category === 'VIDEO' && view.sources?.length > 0 && view.sources[0].src ) {
			this.url = view.sources[0].src;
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
					north: 46.15757,
					south: 37.68447,
					east: -87.11057,
					west: -97.5366,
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

	const [ { data } ] = await ( await fetch( 'https://www.511ia.org/api/graphql', options ) ).json();
	const cameras = [];

	for ( const camGroup of data.mapFeaturesQuery.mapFeatures ) {
		if ( camGroup.__typename !== 'Camera' || !camGroup.views ) {
			continue;
		}

		const coordinates = camGroup.features?.[0]?.geometry?.coordinates ?? [ camGroup.bbox[0], camGroup.bbox[1] ];
		for ( const view of camGroup.views ) {
			const hasVideo = view.category === 'VIDEO' && view.sources?.length > 0 && view.sources[0].src;
			if ( !hasVideo && !view.url ) {
				continue;
			}

			cameras.push( new Camera( view, coordinates ) );
		}
	}

	return { other: cameras };
}

export default [ 'Iowa', compile ];