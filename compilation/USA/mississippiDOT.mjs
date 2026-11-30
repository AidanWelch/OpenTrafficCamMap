import standardizeDirection from '../utils/standardizeDirection.cjs';

const SWITCH_IMAGE_RE = /onclick="javascript:switchImage\('([^']*)',\s*'([^']*)',\s*'([^']*)'[^"<]*"[^>]*>([^<]*)<\/a>/g;
const STREAM_URL_RE = /^https:\/\/([^/]+)\/thumbnail\?application=([^&]+)&streamname=([^&.]+)\.stream/i;

class Camera {
	constructor ( description, direction, latitude, longitude, url ) {
		this.description = description;
		if ( direction ) {
			const standardized = standardizeDirection( direction );
			if ( /^[NSEW]{1,2}$/.test( standardized ) ) {
				this.direction = standardized;
			}
		}

		this.latitude = latitude;
		this.longitude = longitude;
		this.url = url;
		this.encoding = 'H.264';
		this.format = 'M3U8';
	}
}

async function fetchTextWithRetry ( url, fetchinit ) {
	for ( let attempt = 0; attempt < 3; attempt++ ) {
		try {
			const res = await fetch( url, fetchinit );
			if ( !res.ok ) {
				return null;
			}

			return await res.text();
		} catch {
			if ( attempt === 2 ) {
				return null;
			}

			await new Promise( ( resolve ) => setTimeout( resolve, 1000 * ( attempt + 1 ) ) );
		}
	}

	return null;
}

async function compile ( fetchinit ) {
	const init = {
		...fetchinit,
		method: 'POST',
		headers: {
			...( fetchinit?.headers ?? {}),
			'Content-Type': 'application/json'
		},
		body: '{}'
	};
	const res = await fetch( 'https://www.mdottraffic.com/default.aspx/LoadCameraData', init );
	const data = await res.json();
	const sites = data.d ?? [];
	const cameras = { other: [] };
	const batchSize = 8;

	for ( let i = 0; i < sites.length; i += batchSize ) {
		const batch = sites.slice( i, i + batchSize );
		const batchResults = await Promise.all( batch.map( async ( site ) => {
			const latitude = parseFloat( site.lat );
			const longitude = parseFloat( site.lon );
			if ( Number.isNaN( latitude ) || Number.isNaN( longitude ) ) {
				return [];
			}

			const frameMatch = site.framehtml?.match( /src="([^"]+)"/ );
			if ( !frameMatch ) {
				return [];
			}

			const html = await fetchTextWithRetry( `https://www.mdottraffic.com/${frameMatch[1]}`, fetchinit );
			if ( !html ) {
				return [];
			}

			const siteCameras = [];
			for ( const match of html.matchAll( SWITCH_IMAGE_RE ) ) {
				const [ , snapUrl, , title, dir ] = match;
				const streamMatch = snapUrl.match( STREAM_URL_RE );
				if ( !streamMatch ) {
					continue;
				}

				const [ , host, app, streamName ] = streamMatch;
				const url = `https://${host}/${app}/${streamName}.stream/playlist.m3u8`;
				const description = ( title || site.tooltip || '' ).trim();
				siteCameras.push( new Camera( description, dir.trim(), latitude, longitude, url ) );
			}

			return siteCameras;
		}) );

		for ( const siteCameras of batchResults ) {
			cameras.other.push( ...siteCameras );
		}
	}

	return cameras;
}

export default [ 'Mississippi', compile ];