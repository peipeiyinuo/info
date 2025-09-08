<script setup lang="ts">
import { ref, onUnmounted, onMounted } from 'vue';
import MPEGMode from 'lamejs/src/js/MPEGMode';
import Lame from 'lamejs/src/js/Lame';
import BitStream from 'lamejs/src/js/BitStream';
import lamejs from 'lamejs';

window.MPEGMode = MPEGMode;
window.Lame = Lame;
window.BitStream = BitStream;

let ws: any = '';
const wsUrl = `ws://121.40.41.3:3333/ws/intercom/146039407005-1`;

// 录音相关变量
const mediaRecorder = ref<MediaRecorder | null>(null);
const audioChunks: Blob[] = [];
const audioUrl = ref('');
const isRecording = ref(false);
const audioPlayer = ref<HTMLAudioElement | null>(null);
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

// 获取麦克风流并开始录音
const startRecording = async () => {
  if (!navigator.mediaDevices) {
    console.error('浏览器不支持麦克风访问');
    return;
  }

  // 获取麦克风流
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  mediaRecorder.value = new MediaRecorder(stream);

  // 存储音频数据
  mediaRecorder.value.ondataavailable = async (event) => {
    const arrayBuffer = await event.data.arrayBuffer();

    audioChunks.push(event.data);
    // 音频解码
    // try {
      console.log('arrayBuffer__', arrayBuffer);
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      console.log('audioBuffer++', audioBuffer);
      // // 获取 PCM 数据（以左声道为例）
      // const pcmData = audioBuffer.getChannelData(0);  // 获取左声道数据（float32数组）
      // console.log('PCM ArrayBuffer:', pcmData);

      // 将 PCM 数据转换为 Int16Array 或其他需要的格式
      // const pcmArrayBuffer = new Int16Array(pcmData.length);
      // for (let i = 0; i < pcmData.length; i++) {
      //   pcmArrayBuffer[i] = Math.max(-32768, Math.min(32767, pcmData[i] * 32767)); // 转为16位PCM
      // }
      //
      // // 发送 PCM 数据
      // console.log('PCM ArrayBuffer:', pcmArrayBuffer);
      // ws.send(pcmArrayBuffer.buffer);  // 可以通过 WebSocket 发送 PCM 数据

    // } catch (err) {
    //   console.error("Audio decoding failed:", err);
    // }
  };

  // 录音结束时进行 MP3 编码
  mediaRecorder.value.onstop = async () => {
    const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });

    // 使用 FileReader 读取 Blob 并转换为 Uint8Array
    const reader = new FileReader();
    reader.onloadend = async () => {
      const arrayBuffer = reader.result as ArrayBuffer;
      const audioBuffer = await decodeAudioData(arrayBuffer); // 解码为音频缓冲区
      const mp3Data = encodeMP3(audioBuffer); // 编码为 MP3

      // 创建 MP3 Blob
      const mp3Blob = new Blob([mp3Data], { type: 'audio/mp3' });
      const mp3Url = URL.createObjectURL(mp3Blob);
      console.log('mp3Data', mp3Data);

      audioUrl.value = mp3Url;
      if (audioPlayer.value) {
        audioPlayer.value.src = mp3Url;
      }
    };

    // 读取 Blob 内容
    reader.readAsArrayBuffer(audioBlob);
  };

  // 开始录音
  mediaRecorder.value.start(500);
  isRecording.value = true;
};

// 停止录音
const stopRecording = () => {
  if (mediaRecorder.value && isRecording.value) {
    mediaRecorder.value.stop();
    isRecording.value = false;
  }
};

// 播放音频
const playAudio = () => {
  if (audioPlayer.value) {
    audioPlayer.value.play();
  }
};

// 使用 lamejs 编码音频为 MP3
const encodeMP3 = (audioBuffer: AudioBuffer) => {
  const mp3Encoder = new lamejs.Mp3Encoder(1, 44100, 128); // 1 channel, 44100Hz, 128kbps
  const mp3Data: number[] = [];

  // 获取 PCM 数据
  const samples = audioBuffer.getChannelData(0); // 获取左声道音频数据
  const buffer = new Int16Array(samples.length);

  // 转换为 16-bit PCM 格式
  for (let i = 0; i < samples.length; i++) {
    buffer[i] = samples[i] * 32767.5; // 转换为 16-bit PCM
  }

  // 编码为 MP3
  const mp3Bytes = mp3Encoder.encodeBuffer(buffer);
  mp3Data.push(...mp3Bytes);

  const mp3End = mp3Encoder.flush();
  mp3Data.push(...mp3End);

  return new Uint8Array(mp3Data);
};

// 解码音频数据
const decodeAudioData = (arrayBuffer: ArrayBuffer): Promise<AudioBuffer> => {
  return new Promise((resolve, reject) => {
    audioContext.decodeAudioData(arrayBuffer, resolve, reject);
  });
};

function initWebSocket() {
  ws = new WebSocket(wsUrl);
  ws.onopen = function () {
    ws.send(JSON.stringify({ action: "start", operator: "user-1001" }));
    console.log('WebSocket连接已打开');
  };
  ws.onmessage = function (event) {
    console.log('收到消息：', event.data);
  };
  ws.onclose = function () {
    console.log('WebSocket连接已关闭');
  };
  ws.onerror = function (error) {
    console.error('WebSocket错误：', error);
  };
}

function openWs() {
  initWebSocket();
}

function closeWs() {
  ws.close();
}

onMounted(async () => {
  // 加载 AudioWorklet 模块
  audioContext.audioWorklet.addModule('./pcm-processor.js').then(async () => {
    // 创建 AudioWorkletNode
    const audioWorkletNode = new AudioWorkletNode(audioContext, 'my-audio-processor');

    // 设置输入和输出
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const source = audioContext.createMediaStreamSource(stream);
    source.connect(audioWorkletNode);
    audioWorkletNode.connect(audioContext.destination);

    // 监听从 AudioWorklet 处理器发送的消息
    audioWorkletNode.port.onmessage = (event) => {
      const processedData = event.data.data;
      // 将处理后的音频数据发送到 WebSocket 服务器
      ws.send(processedData);
    };
  });
});

onUnmounted(() => {
  // 清理
  if (mediaRecorder.value) {
    mediaRecorder.value.stream.getTracks().forEach(track => track.stop());
  }
});

</script>

<template>
  <div class="info_wrap">
    <button @click="openWs">打开websocket</button>
    <button @click="closeWs">关闭websocket</button>
    <button @click="startRecording" :disabled="isRecording">开始录音</button>
    <button @click="stopRecording" :disabled="!isRecording">停止录音</button>
    <button @click="playAudio" :disabled="!audioUrl">播放音频</button>
    <audio ref="audioPlayer" controls></audio>
  </div>
</template>

<style scoped lang="scss">
.info_wrap {
  width: 100vw;
  height: 100vh;
  background: #747bff;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 20px;
  overflow: auto;
}

button {
  padding: 10px 20px;
  font-size: 16px;
  cursor: pointer;
  background-color: #fff;
  border: none;
  border-radius: 5px;
  color: #333;
}

button:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}
</style>
