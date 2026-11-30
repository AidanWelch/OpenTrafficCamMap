import { compileState } from '../utils/newEngland511.mjs';

async function compile () {
	return compileState( 'Vermont' );
}

export default [ 'Vermont', compile ];