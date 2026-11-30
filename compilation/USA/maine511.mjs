import { compileState } from '../utils/newEngland511.mjs';

async function compile () {
	return compileState( 'Maine' );
}

export default [ 'Maine', compile ];