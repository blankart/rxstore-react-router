import * as React from 'react'
import { __RouterContext, RouteComponentProps } from 'react-router'
import { Action, RxStore } from 'rxstore-observer'
import { CallHistoryAction } from '../types'
import { CALL_HISTORY, LOCATION_CHANGE } from '../constants'

/**
 * `useLayoutEffect` in the browser, so the subscription is in place before
 * any child can dispatch. React warns about it during server rendering,
 * where no effects run anyway, so `useEffect` is used there.
 */
const useIsomorphicLayoutEffect = typeof window !== 'undefined' &&
    typeof window.document !== 'undefined' &&
    typeof window.document.createElement !== 'undefined'
    ? React.useLayoutEffect
    : React.useEffect

type TeardownRef = React.MutableRefObject<( () => void ) | null>

const teardown = ( teardownRef: TeardownRef ) => {
    const current = teardownRef.current
    teardownRef.current = null
    if ( current ) {
        current()
    }
}

const callHistory = ( history: RouteComponentProps[ 'history' ], action: CallHistoryAction ) => {
    const { go, goBack, push, replace, goForward } = history
    const { payload: { method, args } } = action
    switch ( method ) {
    case 'push': 
        push( ...args as [ string, unknown ] ) 
        break
    case 'replace':
        replace( ...args as [ string, unknown ] )
        break
    case 'go':
        go( ...args as [ number ] )
        break
    case 'goBack':
        goBack()
        break
    case 'goForward':
        goForward()
        break
    default: break
    }
}

/**
 * Creates a component which connects the store to the
 * __RouterContext provider in `react-router`. It dispatches
 * `LOCATION_CHANGE` whenever the router context changes,
 * and calls `history` for every `CALL_HISTORY` action.
 * 
 * @param {RxStore<S, T>}store 
 */
const createRouterObserver = <
    S extends Record<string, any>,
    T extends Action & Record<string, any>,
>( store: RxStore<S, T> ) => {
    if ( ! store.getState || ! store.dispatch ) {
        throw new Error( 'Parameter passed is not a valid store.' )
    }

    /**
     * Rendered before the children, so that it is subscribed before any of
     * them can dispatch while mounting.
     */
    const Subscriber = ( { teardownRef }: { teardownRef: TeardownRef } ) => {
        const router = React.useContext( __RouterContext )
        useIsomorphicLayoutEffect( () => {
            if ( ! router ) {
                throw new Error( 'The router observer must be rendered inside a `react-router` Router.' )
            }

            teardown( teardownRef )
            teardownRef.current = store.subscribe( action => {
                if ( action.type === CALL_HISTORY ) {
                    callHistory( router.history, action as unknown as CallHistoryAction )
                }
            } )

            // Dispatched after subscribing, so that redirects made in reaction to it are heard.
            const { location, match } = router
            store.dispatch( { type: LOCATION_CHANGE, payload: { location, match } } as unknown as T )
        }, [ router ] )

        return null
    }

    /**
     * Rendered after the children, so that it is still subscribed when they
     * dispatch while unmounting.
     */
    const Unsubscriber = ( { teardownRef }: { teardownRef: TeardownRef } ) => {
        useIsomorphicLayoutEffect( () => () => teardown( teardownRef ), [] )

        return null
    }

    const RouterObserver = ( { children }: { children?: React.ReactNode } ) => {
        const teardownRef: TeardownRef = React.useRef<( () => void ) | null>( null )

        return (
            <>
                <Subscriber teardownRef={ teardownRef }/>
                { children }
                <Unsubscriber teardownRef={ teardownRef }/>
            </>
        )
    }

    return RouterObserver
}

export default createRouterObserver
