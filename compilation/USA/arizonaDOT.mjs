import { JSDOM } from 'jsdom';

// Even just 60 requests in a minute sometimes gives the error
// `HTTP request quota exceeded! Maximum admitted 100 per Minute. Please wait before refreshing the page.`
const BATCH_SIZE = 50;
const BATCH_WAIT_TIME = 60 * 1000;

class Camera {
	constructor ( description, url, location, refreshRate ) {
		this.description = description.trim();
		this.url = url;
		this.latitude = location[0];
		this.longitude = location[1];
		this.updateRate = refreshRate;
		this.encoding = 'JPEG';
		this.format = 'IMAGE_STREAM';
	}
}

async function compile () {
	const data = await ( await fetch( 'https://az511.gov/map/mapIcons/Cameras' ) ).json();
	const cameras = { other: [] };
	const promises = [];
	const count = data['item2'].length;
	console.info( `Arizona: scraping ${count} cameras, will take at least ${Math.round( ( count/BATCH_SIZE )*BATCH_WAIT_TIME*0.001 )} seconds` );
	for ( const cam of data['item2'] ) {
		if ( promises.length >= BATCH_SIZE ) {
			await Promise.all( promises );
			promises.length = 0;
			await new Promise( res => setTimeout( res, BATCH_WAIT_TIME ) );
		}

		promises.push( ( async () => {
			const html = await ( await fetch( `https://az511.gov/tooltip/Cameras/${cam.itemId}` ) ).text();
			const { document } = new JSDOM( html ).window;
			const carousel = document.getElementsByClassName( 'cctvCameraCarousel' );
			if ( carousel.length === 0 ) {
				throw new Error( `no carousel found for camera ${cam.itemId}, probably ratelimited` );
			}

			const titles = carousel[0].getElementsByClassName( 'dirDescHeader' );
			const views = carousel[0].getElementsByClassName( 'carouselCctvImage' );
			if ( titles.length !== views.length ) {
				throw new Error( `titles and views don't match in length in ${cam.itemId}` );
			}

			for ( let i = 0; i < titles.length; i++ ) {
				const v = views[i];

				cameras['other'].push( new Camera(
					titles[i].textContent,
					'https://az511.gov' + v.getAttribute( 'data-lazy' ),
					cam.location,
					Number( v.getAttribute( 'data-refresh-rate' ) )
				) );
			}
		})() );
	}

	await Promise.all( promises );

	return cameras;
}

export default [ 'Arizona', compile ];