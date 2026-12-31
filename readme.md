# RxStore React Router

This is the official React Router bindings for [RxStore Observer](https://github.com/blankart/rxstore-observer).

This project is currently in development.

### Installation:
`react` (16.8 or newer), `react-router` (5.2 or newer, not 6) and `rxstore-observer` (1.1.1 or newer) are peer dependencies, so install them together with this package. The examples also use `react-router-dom`:
```bash
npm install rxstore-react-router rxstore-observer react react-dom react-router@^5.2.0 react-router-dom@^5.2.0
```
TypeScript users also need `@types/react-router`.

### Usage:
```jsx
import * as React from 'react'
import * as ReactDOM from 'react-dom'
import { createRouterObserver, push, routerReducer } from 'rxstore-react-router'
import { createRxStore, combineReducers } from 'rxstore-observer'
import { BrowserRouter as Router } from 'react-router-dom'
import { Switch, Route } from 'react-router'

const main = ( state = {}, action ) => state
const store = createRxStore( combineReducers( { main, route: routerReducer } ) )

const RouterObserver = createRouterObserver( store )

// Calls history.push. Awesome!
const Path1 = () => <button onClick={ () => store.dispatch( push( '/path-2' ) ) }>Go to path 2</button>
const Path2 = () => <div>Path 2</div>

const YourAwesomeApp = () => {
    return (
        <Router>
            <RouterObserver>
                <Switch>
                    <Route path="/" exact={ true } component={ Path1 }/>
                    <Route path="/path-2" exact={ true } component={ Path2 }/>
                </Switch>
            </RouterObserver>
        </Router>
    )
}

ReactDOM.render( <YourAwesomeApp/>, document.getElementById( 'root' ) )
```

History actions (`push`, `replace`, `go`, `goBack`, `goForward`) only do something while `RouterObserver` is mounted, so dispatch them from inside your app (an event handler or an effect), or after it has rendered. One dispatched before rendering is ignored.

The current `location` and `match` are kept in the store by `routerReducer`.

### Upgrading to 2.0
- `react`, `react-router` and `rxstore-observer` are now peer dependencies. Add them to your own app if you relied on this package to install them. `react-dom`, `react-router-dom`, `rxjs` and `typescript` are no longer installed by this package.
- `react-rxstore-observer` is no longer a dependency. Install it yourself if your app uses it.
- In TypeScript, `RouterState[ 'location' ]` is now `react-router`'s location (`pathname`, `search`, `hash`, `state`), which is what it always was at runtime. The initial state no longer has browser-only fields such as `href` or `assign`.
- `RouterObserver` now subscribes before its children mount, so redirects they dispatch while mounting work.
