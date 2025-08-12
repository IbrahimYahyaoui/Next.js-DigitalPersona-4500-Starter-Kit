"use client";
import { useEffect, useState } from "react";
import { useLoadScript } from "@/hooks/useLoadScript";

declare global {
  interface Window {
    Fingerprint: any;
  }
}

export default function FingerprintCapture() {
  const webSdkLoaded = useLoadScript("/sdk/websdk.client.min.js");
  const fingerprintLoaded = useLoadScript("/sdk/fingerprint.sdk.min.js");

  const [status, setStatus] = useState("Loading SDK...");
  const [readers, setReaders] = useState<string[]>([]);
  const [samples, setSamples] = useState<
    { image: string; reader: string; time: string }[]
  >([]);

  useEffect(() => {
    if (
      webSdkLoaded &&
      fingerprintLoaded &&
      typeof window !== "undefined" &&
      window.Fingerprint
    ) {
      initFingerprint();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webSdkLoaded, fingerprintLoaded]);

  function initFingerprint() {
    const api = new window.Fingerprint.WebApi({ debug: true });

    api.onDeviceConnected = async (e: any) => {
      setStatus(`Reader connected: ${e.deviceUid}`);
      await refreshReaders(api);
    };
    api.onDeviceDisconnected = async (e: any) => {
      setStatus(`Reader disconnected: ${e.deviceUid}`);
      await refreshReaders(api);
    };
    api.onSamplesAcquired = (event: any) => {
      const reader = event.deviceUid;
      const samplesData = JSON.parse(event.samples);
      const images = samplesData.map(
        (sample: string) =>
          `data:image/png;base64,${btoa(
            window.Fingerprint.b64UrlToUtf8(sample)
          )}`
      );
      setSamples((prev) => [
        { reader, time: new Date().toLocaleTimeString(), image: images[0] },
        ...prev,
      ]);
    };

    api
      .startAcquisition(window.Fingerprint.SampleFormat.PngImage)
      .then(() => setStatus("Capturing started"))
      .catch((err: any) => setStatus(`Error: ${err.message}`));
  }

  async function refreshReaders(api: any) {
    try {
      const list = await api.enumerateDevices();
      setReaders(list);
    } catch (err: any) {
      setStatus(`Error: ${err.message}`);
    }
  }

  return (
    <div>
      <h2>Fingerprint Capture</h2>
      <p>Status: {status}</p>

      <h3>Connected Readers</h3>
      <ul>
        {readers.map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ul>

      <h3>Captured Samples</h3>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
        {samples.map((s, i) => (
          <div key={i}>
            <p>
              {s.reader} — {s.time}
            </p>
            <img
              src={s.image}
              alt="fingerprint"
              style={{ maxWidth: "150px" }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
