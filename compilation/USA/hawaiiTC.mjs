
class Camera {
	constructor ( cam ) {
		this.description = cam.description;
		this.latitude = cam.location.coordinates.latitude;
		this.longitude = cam.location.coordinates.longitude;

		let bestImage = null;
		for ( const image of cam.images ) {
			if ( image.status !== 'OK' ) {
				continue;
			}

			bestImage = bestImage ?? image;

			image.type = image.type.toLowerCase();
			if ( image.type === 'stream' ) {
				bestImage = image;
				break;
			}

			if ( image.isNative ) {
				bestImage = image;
			}
		}

		if ( bestImage === null ) {
			throw new Error( 'no valid image' );
		}

		this.url = bestImage.URL;
		if ( bestImage.type === 'stream' ) {
			this.encoding = 'H.264';
			this.format = 'M3U8';
		} else {
			this.encoding = 'JPEG';
			this.format = 'IMAGE_STREAM';
		}
	}
}

async function compile ( ) {
	const data = await ( await fetch( 'http://a.cameraservice.goakamai.org/cameras', { headers: { 'X-Icx-Copyright': 'ICxTransportationGroup', 'X-Icx-Ts': Date.now(), 'Origin': 'http://goakamai.org' } }) ).json();
	const cameras = {};

	for ( const cam of data ) {
		if ( cameras.other === undefined ) {
			cameras.other = [];
		}

		try {
			cameras.other.push( new Camera( cam ) );
		} catch {
			// just ignore the camera if there are no ok image sources
		}
	}

	return cameras;
}

export default [ 'Hawaii', compile ];