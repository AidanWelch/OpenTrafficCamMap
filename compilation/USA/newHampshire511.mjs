import { compileState } from '../utils/newEngland511.mjs';

async function compile () {
	return compileState( 'New Hampshire' );
}

export default [ 'New Hampshire', compile ];