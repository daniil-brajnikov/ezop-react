import { connect } from 'react-redux';
import { RootState } from '../redux/types';
import Dictionary from '../components/Dictionary/Dictionary';
import { AppDispatch } from '../redux/types';
import { dictionaryFsa, setItemDescription } from '../redux/modules/dictionary';
import { queryFsa } from '../redux/modules/query';

const mapState = (state: RootState) => {
  const { dictionary, query } = state;

  return {
    items: dictionary.items,
    templatesStatus: dictionary.templatesStatus,
    isOpen: dictionary.isOpen,
    selection: dictionary.selection,
    description: dictionary.selection?.description ?? dictionary.description,
    value: query.value
  };
};

const mapDispatch = (dispatch: AppDispatch) => ({
  onCollapseClick: () => {
    dispatch(dictionaryFsa.closeDictionary());
  },
  onItemClick: (name: string) => {
    dispatch(setItemDescription(name));
  },
  onApplyButtonClick: (newValue: string) => {
    dispatch(queryFsa.setValue(newValue));
  }
});

export default connect(mapState, mapDispatch)(Dictionary);
