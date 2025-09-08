class MyAudioProcessor extends AudioWorkletProcessor {
    constructor() {
        super();
        this.port.onmessage = (event) => {
            console.log('Message from main thread:', event.data);
        };
    }

    process(inputs, outputs, parameters) {
        const input = inputs[0];
        const output = outputs[0];

        if (!input || !output) return true;

        for (let channel = 0; channel < input.length; channel++) {
            const inputChannel = input[channel];
            const outputChannel = output[channel];

            for (let i = 0; i < inputChannel.length; i++) {
                // 这里进行音频处理
                outputChannel[i] = inputChannel[i] * 0.5; // 示例：将输入信号减半
            }
        }

        // 将处理后的音频数据发送到主线程
        this.port.postMessage({ data: output.getChannelData(0) });

        return true;
    }
}

registerProcessor('my-audio-processor', MyAudioProcessor);
