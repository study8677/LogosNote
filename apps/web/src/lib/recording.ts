interface RecordingHandlers {
  onStop: () => void;
  onEmpty: () => void;
  onAudio: (audioUrl: string) => void;
}

export function handleRecording(recorder: MediaRecorder, handlers: RecordingHandlers) {
  const chunks: Blob[] = [];
  recorder.ondataavailable = ({ data }) => {
    if (data.size > 0) chunks.push(data);
  };

  recorder.onstop = () => {
    recorder.stream.getTracks().forEach((track) => track.stop());
    handlers.onStop();

    if (chunks.length === 0) {
      handlers.onEmpty();
      return;
    }

    const reader = new FileReader();
    reader.onload = () => handlers.onAudio(reader.result as string);
    reader.readAsDataURL(new Blob(chunks, { type: "audio/webm" }));
  };
}
