import assert from 'assert/strict';
import { readdir } from 'fs/promises';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

describe( 'USA state compilation modules', function () {
	it( 'should export ISO 3166-2 subdivision codes', async function () {
		const dir = path.join( path.dirname( fileURLToPath( import.meta.url ) ), '..', 'compilation', 'USA' );
		const files = ( await readdir( dir ) ).filter( f => f !== 'index.mjs' && f.endsWith( '.mjs' ) );
		assert.ok( files.length > 0, 'expected USA state modules' );
		for ( const file of files ) {
			const mod = await import( pathToFileURL( path.join( dir, file ) ).href );
			const [ state ] = mod.default;
			assert.match( state, /^US-[A-Z]{2}$/, `${file} should export an ISO 3166-2 code` );
		}
	} );
} );
