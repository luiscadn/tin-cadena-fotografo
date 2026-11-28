// src/main.tsx

import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import App from './App'
import { I18nProvider } from './i18n'
import { store, persistor } from './store/store'
import './styles/globals.css'


// antes de montar GSAP/Lenis: el navegador no debe restaurar la posición al recargar
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
if (!location.hash) window.scrollTo(0, 0)

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element not found')
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <I18nProvider>
          <App />
        </I18nProvider>
      </PersistGate>
    </Provider>
  </React.StrictMode>,
)