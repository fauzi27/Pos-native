import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import type { ChatMessage, MenuItem, TransactionRecord } from '../types/pos';
import { askAssistant } from '../services/aiService';

interface AiAssistantWidgetProps {
  transactions: TransactionRecord[];
  menus: MenuItem[];
}

export default function AiAssistantWidget({
  transactions,
  menus,
}: AiAssistantWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Halo bosku! Saya asisten AI ISZI. Ada yang bisa saya bantu tentang aplikasi ini atau data penjualan hari ini?',
      timestamp: Date.now(),
    },
  ]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      sender: 'user',
      text,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const reply = await askAssistant(text, transactions, menus);
      setMessages((prev) => [
        ...prev,
        {
          id: `b_${Date.now()}`,
          sender: 'bot',
          text: reply,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Buka Asisten AI"
        onPress={() => setOpen(true)}
        style={styles.fab}
      >
        <FontAwesome5 name="robot" size={22} color="#FFFFFF" />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="slide">
        <View style={styles.backdrop}>
          <View style={styles.chatBox}>
            <View style={styles.chatHeader}>
              <View style={styles.chatHeaderLeft}>
                <FontAwesome5 name="robot" size={18} color="#FFFFFF" />
                <Text style={styles.chatTitle}>Asisten Pintar AI</Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Tutup Chat AI"
                onPress={() => setOpen(false)}
              >
                <FontAwesome5 name="times" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.msgList} contentContainerStyle={{ padding: 12, gap: 10 }}>
              {messages.map((m) => (
                <View
                  key={m.id}
                  style={[
                    styles.bubbleRow,
                    m.sender === 'user' ? styles.userRow : styles.botRow,
                  ]}
                >
                  <View
                    style={[
                      styles.bubble,
                      m.sender === 'user' ? styles.userBubble : styles.botBubble,
                    ]}
                  >
                    <Text
                      style={[
                        styles.bubbleText,
                        m.sender === 'user' ? styles.userText : styles.botText,
                      ]}
                    >
                      {m.text}
                    </Text>
                  </View>
                </View>
              ))}
              {loading ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator size="small" color="#2563EB" />
                  <Text style={styles.loadingText}>Sedang berpikir...</Text>
                </View>
              ) : null}
            </ScrollView>

            <View style={styles.inputBar}>
              <TextInput
                accessibilityLabel="Tanya Asisten AI"
                placeholder="Tanya omzet, stok, atau bantuan..."
                placeholderTextColor="#9CA3AF"
                value={input}
                onChangeText={setInput}
                onSubmitEditing={send}
                style={styles.input}
              />
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Kirim Pesan AI"
                onPress={send}
                style={styles.sendBtn}
              >
                <FontAwesome5 name="paper-plane" size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 84,
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    padding: 16,
  },
  chatBox: {
    width: '100%',
    maxWidth: 360,
    height: 430,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
  },
  chatHeader: {
    backgroundColor: '#2563EB',
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chatHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chatTitle: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  msgList: { flex: 1, backgroundColor: '#F9FAFB' },
  bubbleRow: { flexDirection: 'row' },
  userRow: { justifyContent: 'flex-end' },
  botRow: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '85%', padding: 10, borderRadius: 12 },
  userBubble: { backgroundColor: '#2563EB' },
  botBubble: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB' },
  bubbleText: { fontSize: 13, lineHeight: 19 },
  userText: { color: '#FFFFFF' },
  botText: { color: '#374151' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  loadingText: { fontSize: 12, color: '#6B7280', fontStyle: 'italic' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    color: '#111827',
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
