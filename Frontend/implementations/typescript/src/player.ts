// Copyright Epic Games, Inc. All Rights Reserved.

export * from '@epicgames-ps/lib-pixelstreamingfrontend-ue5.7';
export * from '@epicgames-ps/lib-pixelstreamingfrontend-ui-ue5.7';
import { Config, PixelStreaming, Logger, LogLevel, NumericParameters } from '@epicgames-ps/lib-pixelstreamingfrontend-ue5.7';
import { Application, PixelStreamingApplicationStyle } from '@epicgames-ps/lib-pixelstreamingfrontend-ui-ue5.7';
const PixelStreamingApplicationStyles =
    new PixelStreamingApplicationStyle();
PixelStreamingApplicationStyles.applyStyleSheet();

// expose the pixel streaming object for hooking into. tests etc.
declare global {
    interface Window { pixelStreaming: PixelStreaming; }
}

document.body.onload = function() {
    // Force body background to black immediately
    document.body.style.backgroundColor = "black";
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.overflow = "hidden"; // Prevent scrollbars

    Logger.InitLogging(LogLevel.Warning, true);

	// Create a config object
    // Explicitly log URL parameters for debugging
    console.log("Parsing URL Parameters:", window.location.search);
	const config = new Config({ useUrlParams: true });

    // Debug Config Values
    console.log("Config MinBitrate:", config.getNumericSettingValue(NumericParameters.WebRTCMinBitrate));
    console.log("Config MaxBitrate:", config.getNumericSettingValue(NumericParameters.WebRTCMaxBitrate));

	// Create the main Pixel Streaming object for interfacing with the web-API of Pixel Streaming
	const stream = new PixelStreaming(config);

	const application = new Application({
		stream,
		onColorModeChanged: (isLightMode) => PixelStreamingApplicationStyles.setColorMode(isLightMode)
	});
	document.body.appendChild(application.rootElement);

	window.pixelStreaming = stream;

    // Enforce High Quality settings on connection
    stream.addEventListener('webRtcConnected', () => {
        Logger.Info("✅ Connected! Applying High Quality Settings...");

        // 1. Mode CBR (Sabet)
        stream.emitConsoleCommand("PixelStreaming.Encoder.RateControl CBR");

        // 2. Set Bitrate to 20 Mbps (sufficient for 1080p60)
        // If 4K, consider increasing to 40000000 or 50000000
        const targetBitrate = 20000000; 
        stream.emitConsoleCommand(`PixelStreaming.Encoder.TargetBitrate ${targetBitrate}`);
        stream.emitConsoleCommand(`PixelStreaming.Encoder.MinBitrate ${targetBitrate}`);
        stream.emitConsoleCommand(`PixelStreaming.Encoder.MaxBitrate ${targetBitrate}`);
        
        // 3. Force FPS 60
        stream.emitConsoleCommand("t.MaxFPS 60");
        
        // 4. Disable Motion Blur for clearer stream
        stream.emitConsoleCommand("r.MotionBlurQuality 0");
    });
}
