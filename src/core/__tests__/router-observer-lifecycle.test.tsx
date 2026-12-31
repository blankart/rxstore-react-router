import * as React from 'react'
import { combineReducers, createRxStore } from 'rxstore-observer'
import { MemoryRouter } from 'react-router-dom'
import { Switch, Route, RouteComponentProps } from 'react-router'
import { act, render } from '@testing-library/react'
import createRouterObserver from '../create-router-observer'
import routerReducer from '../router-reducer'
import { go, goBack, goForward, push, replace } from '../actions'
import { RouterAction, RouterState } from '../../types'
import { LOCATION_CHANGE } from '../../constants'

const createStore = () => createRxStore( combineReducers<{ route: RouterState }, RouterAction>( { route: routerReducer } ) )

/** Renders the observer in a memory router, and exposes the router's history. */
const renderApp = ( children: React.ReactNode = null ) => {
    const store = createStore()
    const RouterObserver = createRouterObserver( store )
    let history = undefined as unknown as RouteComponentProps[ 'history' ]
    const result = render(
        <MemoryRouter>
            <Route render={ props => {
                history = props.history
                return null
            } }/>
            <RouterObserver>{ children }</RouterObserver>
        </MemoryRouter>
    )
    return { store, result, history }
}

describe( 'createRouterObserver lifecycle', () => {
    test.each( [
        [ 'useEffect', React.useEffect ],
        [ 'useLayoutEffect', React.useLayoutEffect ],
    ] )( 'A page can redirect in %s on mount', ( _, useEffect ) => {
        const store = createStore()
        const RouterObserver = createRouterObserver( store )
        const Home = () => {
            useEffect( () => {
                store.dispatch( push( '/login' ) )
            }, [] )
            return <>home</>
        }

        const { container } = render(
            <MemoryRouter>
                <RouterObserver>
                    <Switch>
                        <Route path="/login">login</Route>
                        <Route path="/" component={ Home }/>
                    </Switch>
                </RouterObserver>
            </MemoryRouter>
        )

        expect( container.textContent ).toBe( 'login' )
        expect( store.getState().route.location.pathname ).toBe( '/login' )
    } )

    test( 'A page can redirect in componentDidMount', () => {
        const store = createStore()
        const RouterObserver = createRouterObserver( store )
        class Home extends React.Component {
            componentDidMount() {
                store.dispatch( push( '/login' ) )
            }
            render() {
                return <>home</>
            }
        }

        const { container } = render(
            <MemoryRouter>
                <RouterObserver>
                    <Switch>
                        <Route path="/login">login</Route>
                        <Route path="/" component={ Home }/>
                    </Switch>
                </RouterObserver>
            </MemoryRouter>
        )

        expect( container.textContent ).toBe( 'login' )
    } )

    test( 'A redirect made in reaction to LOCATION_CHANGE is followed', () => {
        const store = createStore()
        store.subscribe( action => {
            if ( action.type === LOCATION_CHANGE && action.payload.location.pathname === '/' ) {
                store.dispatch( push( '/login' ) )
            }
        } )
        const RouterObserver = createRouterObserver( store )

        render( <MemoryRouter><RouterObserver/></MemoryRouter> )

        expect( store.getState().route.location.pathname ).toBe( '/login' )
    } )

    test( 'Every history action reaches the router once, and location and match are stored', () => {
        const { store, history } = renderApp()
        const changes = jest.fn()
        store.subscribe( action => action.type === LOCATION_CHANGE && changes( action.payload.location.pathname ) )
        const run = ( action: RouterAction ) => act( () => {
            store.dispatch( action )
        } )

        run( push( '/a' ) )
        run( push( '/b' ) )
        run( goBack() )
        run( goForward() )
        run( go( - 1 ) )
        run( replace( '/c' ) )

        expect( changes.mock.calls.map( ( [ pathname ] ) => pathname ) ).toEqual( [ '/a', '/b', '/a', '/b', '/a', '/c' ] )
        expect( store.getState().route.location ).toBe( history.location )
        expect( store.getState().route.match.url ).toBe( '/' )
    } )

    test( 'Unmounting unsubscribes', () => {
        const { store, result, history } = renderApp()

        result.unmount()
        store.dispatch( push( '/a' ) )

        expect( history.location.pathname ).toBe( '/' )
    } )

    test( 'A child can redirect while unmounting', () => {
        const store = createStore()
        const RouterObserver = createRouterObserver( store )
        let history = undefined as unknown as RouteComponentProps[ 'history' ]
        class Child extends React.Component {
            componentWillUnmount() {
                store.dispatch( push( '/bye' ) )
            }
            render() {
                return null
            }
        }
        const Root = ( { show }: { show: boolean } ) => (
            <MemoryRouter>
                <Route render={ props => {
                    history = props.history
                    return null
                } }/>
                { show && <RouterObserver><Child/></RouterObserver> }
            </MemoryRouter>
        )

        const { rerender } = render( <Root show={ true }/> )
        rerender( <Root show={ false }/> )

        expect( history.location.pathname ).toBe( '/bye' )
    } )

    test( 'The initial state only has plain data', () => {
        const { location } = routerReducer( undefined, { type: 'INIT' } as unknown as RouterAction )

        expect( location ).toEqual( { pathname: '', search: '', hash: '', state: undefined } )
    } )

    test( 'Rendering outside of a Router is reported clearly', () => {
        jest.spyOn( console, 'error' ).mockImplementation( () => undefined )
        const RouterObserver = createRouterObserver( createStore() )

        expect( () => render( <RouterObserver/> ) ).toThrow( 'inside a `react-router` Router' )
        jest.restoreAllMocks()
    } )
} )
