import apiClient from './baseApi';
import type { UserInput,LoadMessagesResponse } from '../types/chat';

const aiSeviceAPi='/api/model'
const chatService = {
  load_conevrstaion: async () => {
    const res = await apiClient.get(`${aiSeviceAPi}/conversation`);
    return res.data;
  },

  load_chat: async (thread_id:string) => {
    const res = await apiClient.get<LoadMessagesResponse>(`${aiSeviceAPi}/chat/${thread_id}`);
    return res.data; 
  },

  user_request_message: async (userInput:UserInput,thread_id:string) => {
    const res = await apiClient.post(`${aiSeviceAPi}/chat/send/${thread_id}`,userInput);
    return res.data;
  },

  new_chat_request: async(userInput:UserInput) => {
    const res = await apiClient.post(`${aiSeviceAPi}/chat`,userInput);
    return res.data;
  }

};

export default chatService;