import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import locale from '../../i18n/locale';
import { Server } from '../../servers/types';
import { C } from './theme';
import { CloseIcon, EditIcon, PlusIcon } from './icons';
import { Radio, ServerSummary } from './ServerParts';

interface Props {
  visible: boolean;
  servers: Server[];
  selectedId?: string | null;
  onClose: () => void;
  onSelect: (server: Server) => void;
  onEdit: (server: Server) => void;
  onAdd: () => void;
}

// Bottom sheet with the saved servers: tap a row to use it (2 taps from the
// login), the pencil to edit or delete it, or add a new one.
const ServerSheet = ({ visible, servers, selectedId, onClose, onSelect, onEdit, onAdd }: Props) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} testID="server-sheet-overlay" />
      <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]} testID="server-sheet">
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {locale.t('Server:Server')}
          </Text>
          <TouchableOpacity
            onPress={onClose}
            style={styles.iconButton}
            accessibilityLabel={locale.t('Server:Close')}
            accessibilityRole="button"
          >
            <CloseIcon />
          </TouchableOpacity>
        </View>
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {servers.map(server => {
            const selected = server.id === selectedId;
            return (
              <View
                key={server.id}
                style={[
                  styles.row,
                  {
                    borderColor: selected ? C.navy : C.border,
                    backgroundColor: selected ? C.selectedBg : C.white,
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.rowMain}
                  onPress={() => onSelect(server)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  testID={`server-row-${server.id}`}
                >
                  <Radio selected={selected} />
                  <ServerSummary server={server} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.iconButton}
                  onPress={() => onEdit(server)}
                  accessibilityLabel={locale.t('Server:Edit')}
                  accessibilityRole="button"
                  testID={`server-edit-${server.id}`}
                >
                  <EditIcon />
                </TouchableOpacity>
              </View>
            );
          })}
        </ScrollView>
        <TouchableOpacity
          style={styles.add}
          onPress={onAdd}
          accessibilityRole="button"
          testID="server-add"
        >
          <PlusIcon />
          <Text style={styles.addText}>{locale.t('Server:Add')}</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: C.overlay },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '80%',
    backgroundColor: C.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 10,
    paddingHorizontal: 18,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#c9cbe0',
    alignSelf: 'center',
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: { fontSize: 20, fontWeight: '700', color: C.text },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  list: { flexGrow: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 8,
    paddingRight: 4,
  },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  add: {
    marginTop: 4,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: C.navy,
    borderRadius: 12,
    backgroundColor: C.white,
  },
  addText: { color: C.navy, fontSize: 15, fontWeight: '500' },
});

export default ServerSheet;
