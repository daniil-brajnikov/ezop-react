import React, { Component } from 'react';
import { Provider } from 'react-redux';
import configureStore from '../redux';
import App from './App/App';
import { dictionaryFsa } from '../redux/modules/dictionary';

const store = configureStore();
let activeRequest: Window['templatesPromise'];
function receiveTemplates(promise: NonNullable<Window['templatesPromise']>) {
  activeRequest = promise;
  promise.then(result => {
    if (activeRequest !== promise) return;
    if (result.error || !result.templates) {
      store.dispatch(dictionaryFsa.setTemplatesError());
    } else {
      store.dispatch(dictionaryFsa.setTemplates(result.templates));
    }
  });
}
if (window.templatesPromise) receiveTemplates(window.templatesPromise);
window.refreshTemplates = () => {
  if (!window.loadTemplates) return;
  store.dispatch(dictionaryFsa.setTemplatesLoading());
  receiveTemplates(window.loadTemplates());
};
window.retryTemplates = window.refreshTemplates;

export default class Root extends Component {
  render() {
    return (
      <Provider store={store}>
        <App />
      </Provider>
    );
  }
}
