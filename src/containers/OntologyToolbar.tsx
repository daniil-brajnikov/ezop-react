import { connect } from 'react-redux';
import { RootState } from '../redux/types';
import OntologyToolbar from '../components/OntologyToolbar/OntologyToolbar';
import { AppDispatch } from '../redux/types';
import { dictionaryFsa } from '../redux/modules/dictionary';
import {
  ontologyFsa,
  publishOntology,
  buildOntology,
  saveOntology
} from '../redux/modules/ontology';

const mapState = (state: RootState) => {
  const {
    ontology: { status }
  } = state;
  const { isDraft } = window.serverData.ontology;

  return {
    status,
    canPublish: isDraft && !state.operation && !!state.ontology.builtId,
    isBuilding: state.operation === 'build',
    isSaving: state.operation === 'save',
    isOntologyReadOnly: !isDraft
  };
};

const mapDispatch = (dispatch: AppDispatch) => ({
  onBuildClick: () => {
    dispatch(buildOntology());
  },
  onDictionaryClick: () => {
    dispatch(dictionaryFsa.toggleDictionary());
  },
  onSaveClick: () => {
    dispatch(saveOntology());
  },
  onPublishClick: () => {
    dispatch(publishOntology());
  },
  onZoomInClick: () => {
    dispatch(ontologyFsa.increaseFont());
  },
  onZoomOutClick: () => {
    dispatch(ontologyFsa.decreaseFont());
  }
});

export default connect(mapState, mapDispatch)(OntologyToolbar);
