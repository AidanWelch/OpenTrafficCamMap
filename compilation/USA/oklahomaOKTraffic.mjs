import standardizeDirection from '../utils/standardizeDirection.cjs';

class Camera {
	constructor ( cam ) {
		this.description = cam.location.trim();
		if ( cam.direction && cam.direction.trim().length !== 0 ) {
			this.direction = standardizeDirection( cam.direction );
		}

		this.latitude = parseFloat( cam.latitude );
		this.longitude = parseFloat( cam.longitude );
		this.url = cam.streamDictionary.streamSrc;
		this.encoding = 'H.264';
		this.format = 'M3U8';
	}
}

async function compile ( fetchinit ) {
	const options = {
		...fetchinit,
		headers: {
			...fetchinit?.headers,
			filter: JSON.stringify({
				include: [
					{
						relation: 'mapCameras',
						scope: {
							include: 'streamDictionary',
							where: {
								status: 'Free',
								type: 'Web',
								blockAtis: '0'
							}
						}
					}
				]
			})
		}
	};
	const data = await ( await fetch( 'https://oktraffic.org/api/CameraPoles', options ) ).json();
	const cameras = [];

	for ( const pole of data ) {
		if ( !Array.isArray( pole.mapCameras ) ) {
			continue;
		}

		for ( const cam of pole.mapCameras ) {
			if ( !cam.streamDictionary?.streamSrc || !cam.location ) {
				continue;
			}

			const latitude = parseFloat( cam.latitude );
			const longitude = parseFloat( cam.longitude );
			if ( Number.isNaN( latitude ) || Number.isNaN( longitude ) ) {
				continue;
			}

			cameras.push( new Camera( cam ) );
		}
	}

	return { other: cameras };
}

export default [ 'Oklahoma', compile ];