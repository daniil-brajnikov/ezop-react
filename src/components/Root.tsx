import React, { Component } from 'react';
import { Provider } from 'react-redux';
import configureStore from '../redux';
import App from './App/App';
import { dictionaryFsa } from '../redux/modules/dictionary';

const store = configureStore();
function receiveTemplates(promise: NonNullable<Window['templatesPromise']>) {
  promise.then(result => {
    if (result.error || !result.templates || !result.descriptions) {
      store.dispatch(dictionaryFsa.setTemplatesError());
    } else {
      window.serverData.templates = result.templates;
      window.serverData.templateDescriptions = result.descriptions;
      store.dispatch(dictionaryFsa.setTemplates(result.templates));
    }
  });
}
if (window.templatesPromise) receiveTemplates(window.templatesPromise);
window.retryTemplates = () => {
  if (
    !window.loadTemplates ||
    store.getState().dictionary.templatesStatus !== 'error'
  )
    return;
  store.dispatch(dictionaryFsa.setTemplatesLoading());
  receiveTemplates(window.loadTemplates());
};

export default class Root extends Component {
  render() {
    return (
      <Provider store={store}>
        <App />
      </Provider>
    );
  }
}
