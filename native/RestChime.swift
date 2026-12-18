import AVFAudio
import Foundation

/// One media cue per rest, scheduled on the audio clock before iOS suspends JS.
@MainActor
final class RestChime {
  private var deadline: Date?
  private var engine: AVAudioEngine?
  private var configurationObserver: NSObjectProtocol?

  func sync(until end: Date?) {
    if end == deadline, engine?.isRunning == true { return }
    stop()
    guard let end, end > Date() else { return }

    let session = AVAudioSession.sharedInstance()
    do {
      // Playback follows the current output and media volume, even in Silent mode.
      try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
      try session.setActive(true)
      let engine = AVAudioEngine()
      self.engine = engine
      deadline = end
      let player = AVAudioPlayerNode()
      let cue = Self.cue
      engine.attach(player)
      engine.connect(player, to: engine.mainMixerNode, format: cue.format)
      try engine.start()

      // An audio route change (e.g. connecting headphones) can stop the engine.
      configurationObserver = NotificationCenter.default.addObserver(
        forName: .AVAudioEngineConfigurationChange, object: engine, queue: .main
      ) { [weak self, weak engine] _ in
        Task { @MainActor in
          guard let self, let engine, self.engine === engine else { return }
          self.sync(until: end)
        }
      }

      player.scheduleBuffer(cue, completionCallbackType: .dataPlayedBack) { [weak self, weak engine] _ in
        // A cancelled node also calls completion. Never stop its replacement.
        Task { @MainActor in
          guard let self, let engine, self.engine === engine else { return }
          self.stop()
        }
      }
      let delay = AVAudioTime.hostTime(forSeconds: max(0, end.timeIntervalSinceNow))
      player.play(at: AVAudioTime(hostTime: mach_absolute_time() + delay))
    } catch {
      stop()
      NSLog("Slop Gym rest chime: %@", error.localizedDescription)
    }
  }

  private func stop() {
    if let configurationObserver {
      NotificationCenter.default.removeObserver(configurationObserver)
      self.configurationObserver = nil
    }
    guard let engine else { return }
    self.engine = nil
    deadline = nil
    engine.stop()
    try? AVAudioSession.sharedInstance().setActive(false)
  }

  // A short bell with a soft attack and a brighter, faster-decaying overtone.
  private static let cue: AVAudioPCMBuffer = {
    let rate = 44_100.0
    let format = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 1)!
    let frames = AVAudioFrameCount(rate * 0.85)
    let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frames)!
    buffer.frameLength = frames
    let samples = buffer.floatChannelData![0]
    for i in 0..<Int(frames) {
      let t = Double(i) / rate
      let phase = 2 * Double.pi * 880 * t
      let tone = 0.62 * sin(phase) * exp(-6 * t) + 0.23 * sin(phase * 2.01) * exp(-11 * t)
      samples[i] = Float(tone * min(1, t / 0.005, (0.85 - t) / 0.03))
    }
    return buffer
  }()
}
