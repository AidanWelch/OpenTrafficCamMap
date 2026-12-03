import path from 'path';
import { readdir } from 'fs/promises';

const dir = new URL( '.', import.meta.url );

export default async function () {
	const cameras = {};
	const files = await readdir( dir );
	for ( const f of files ) {
		if ( f === 'index.mjs' || !path.extname( f ).includes( '.mjs' ) ) {
			continue;
		}

		const [ state, compile ] = ( await import( new URL( f, dir ).href ) ).default;
		const fetchinit = {};
		cameras[state] = compile( fetchinit ).catch( err => {
			console.error( `Compilation for ${state} failed with error:`, err );
		});
	}

	await Promise.all( Object.keys( cameras ).map( async state => cameras[state] = await cameras[state] ) );

	return cameras;
}

// should hash all cameras and add hash to list to compare for duplicates