import standardizeDirection from '../utils/standardizeDirection.cjs';

const directionRegex = /^(?:looking\s+)?(north\s*east|north\s*west|south\s*east|south\s*west|north|south|east|west|ne|nw|se|sw|nb|sb|eb|wb)$/i;

class Camera {
	constructor ( view, coordinates ) {
		this.description = view.title.trim();
		const lastColon = this.description.lastIndexOf( ':' );
		if ( lastColon !== -1 ) {
			const match = this.description.substring( lastColon + 1 )
				.trim()
				.match( directionRegex );
			if ( match !== null ) {
				this.direction = standardizeDirection( match[1] );
			}
		}

		this.longitude = coordinates[0];
		this.latitude = coordinates[1];
		if ( view.category === 'VIDEO' && view.sources?.length > 0 && view.sources[0].src ) {
			this.url = view.sources[0].src.trim();
			this.encoding = 'H.264';
			this.format = 'M3U8';
		} else {
			this.url = view.url.trim()
				.replace( /\?\d+$/, '' );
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
					north: 43.5,
					south: 39.5,
					east: -94.5,
					west: -104.5,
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

	const [ { data } ] = await ( await fetch( 'https://new.511.nebraska.gov/api/graphql', options ) ).json();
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

export default [ 'Nebraska', compile ];