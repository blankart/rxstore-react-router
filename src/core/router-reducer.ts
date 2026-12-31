import { LOCATION_CHANGE } from "../constants"
import { RouterAction, RouterState } from "../types"

const initialRouterState: RouterState = {
    location: {
        pathname: '',
        search: '',
        hash: '',
        state: undefined,
    },
    match: {
        params: {},
        isExact: false,
        path: '',
        url: ''
    }
}
 
/**
 * Custom reducer function for
 * creating a rotuer state inside
 * an RxStore.
 * 
 * @param {RouterState} state 
 * @param {RouterAction} action 
 * 
 * @return {RouterState}
 */
const routerReducer = ( state: RouterState | undefined = initialRouterState, action: RouterAction ): RouterState => {
    switch ( action.type ) {
    case LOCATION_CHANGE: {
        return {
            ...state,
            location: action.payload.location,
            match: action.payload.match
        }
    }
    default: return state
    }
}

export default routerReducer
