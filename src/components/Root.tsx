import React, { Component } from 'react';
import { Provider } from 'react-redux';
import configureStore from '../redux';
import App from './App/App';
import { dictionaryFsa } from '../redux/modules/dictionary';

const store = configureStore();
if (window.templatesPromise) {
  window.templatesPromise.then(result => {
    if (result.error || !result.templates) {
      store.dispatch(dictionaryFsa.setTemplatesError());
    } else {
      window.serverData.templates = result.templates;
      store.dispatch(dictionaryFsa.setTemplates(result.templates));
    }
  });
}

export default class Root extends Component {
  render() {
    return (
      <Provider store={store}>
        <App />
      </Provider>
    );
  }
}
