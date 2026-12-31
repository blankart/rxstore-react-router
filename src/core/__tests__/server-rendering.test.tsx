/**
 * @jest-environment node
 */
import * as React from 'react'
import { combineReducers, createRxStore } from 'rxstore-observer'
import { StaticRouter } from 'react-router'
import createRouterObserver from '../create-router-observer'
import routerReducer from '../router-reducer'
import { RouterAction, RouterState } from '../../types'

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { renderToString } = require( 'react-dom/server' )

describe( 'server rendering', () => {
    test( 'Renders the children without warnings', () => {
        const error = jest.spyOn( console, 'error' )
        const store = createRxStore( combineReducers<{ route: RouterState }, RouterAction>( { route: routerReducer } ) )
        const RouterObserver = createRouterObserver( store )

        const html = renderToString( <StaticRouter><RouterObserver><p>server</p></RouterObserver></StaticRouter> )

        expect( html ).toContain( 'server' )
        expect( error ).not.toBeCalled()
        error.mockRestore()
    } )
} )
