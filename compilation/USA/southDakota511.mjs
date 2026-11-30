import standardizeDirection from '../utils/standardizeDirection.cjs';

const directionRegex = /\b(north[\s-]?east|north[\s-]?west|south[\s-]?east|south[\s-]?west|north|south|east|west|nb|sb|eb|wb)\b/i;

class Camera {
	constructor ( camView, coordinates ) {
		this.description = camView.description.trim();
		const dirMatch = camView.name ? camView.name.match( directionRegex ) : null;
		if ( dirMatch ) {
			this.direction = standardizeDirection( dirMatch[0] );
		}

		this.latitude = coordinates[1];
		this.longitude = coordinates[0];
		this.url = camView.image.trim();
		this.encoding = 'JPEG';
		this.format = 'IMAGE_STREAM';
		if ( this.url.includes( 'camera_unavailable' ) ) {
			this.markedForReview = true;
		}
	}
}

async function compile ( fetchinit ) {
	const data = await ( await fetch( 'https://sd.cdn.iteris-atis.com/geojson/icons/metadata/icons.cameras.geojson', fetchinit ) ).json();
	const cameras = { other: [] };

	for ( const cam of data.features ) {
		if ( !cam.geometry || !Array.isArray( cam.geometry.coordinates ) || !cam.properties || !Array.isArray( cam.properties.cameras ) ) {
			continue;
		}

		for ( const camView of cam.properties.cameras ) {
			if ( !camView.image || !camView.description ) {
				continue;
			}

			cameras.other.push( new Camera( camView, cam.geometry.coordinates ) );
		}
	}

	return cameras;
}

export default [ 'South Dakota', compile ];