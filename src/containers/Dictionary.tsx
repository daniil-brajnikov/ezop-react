import { connect } from 'react-redux';
import { RootState } from '../redux/types';
import Dictionary from '../components/Dictionary/Dictionary';
import { AppDispatch } from '../redux/types';
import { dictionaryFsa } from '../redux/modules/dictionary';
import { DictionaryEntry } from '../global';

const mapState = (state: RootState) => {
  const { dictionary } = state;

  return {
    items: dictionary.items,
    templatesStatus: dictionary.templatesStatus,
    isOpen: dictionary.isOpen,
    selection: dictionary.selection,
    description: dictionary.selection?.description ?? dictionary.description
  };
};

const mapDispatch = (dispatch: AppDispatch) => ({
  onCollapseClick: () => {
    dispatch(dictionaryFsa.closeDictionary());
  },
  onItemClick: (item?: DictionaryEntry) => {
    dispatch(dictionaryFsa.selectItem(item));
  }
});

export default connect(mapState, mapDispatch)(Dictionary);
