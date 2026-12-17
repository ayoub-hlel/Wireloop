// Initialize blocks with duplicate prevention using helpers
import { blockRegistry } from './helpers';

let blocksInitialized = false;

export function initializeBlocks() {
  if (blocksInitialized) {
    console.log('Blocks already initialized, skipping...');
    return;
  }
  
  blocksInitialized = true;
  
  // Clear the block registry for fresh initialization.
  // Block modules run before this function body (ES imports are hoisted) and
  // already dedupe their own definitions, so deleting built-ins here would
  // remove the freshly-registered controls_ifelse / controls_for blocks.
  blockRegistry.clear();

  console.log('Block initialization complete. Registry cleared and ready for block imports.');
}

// Auto-initialize blocks
initializeBlocks();

import '../../blocks/arduino/blocks';
import '../../blocks/bluetooth/blocks';
import '../../blocks/button/blocks';
import '../../blocks/color/blocks';
import '../../blocks/debug/blocks';
import '../../blocks/ir_remote/blocks';
import '../../blocks/functions/blocks';
import '../../blocks/lcd_screen/blocks';
import '../../blocks/led_matrix/blocks';
import '../../blocks/rgbled/blocks';
import '../../blocks/led/blocks';
import '../../blocks/neopixels/blocks';
import '../../blocks/fastled/blocks';
import '../../blocks/writepin/blocks';
import '../../blocks/digitalsensor/blocks';
import '../../blocks/list/blocks';
import '../../blocks/logic/blocks';
import '../../blocks/loops/blocks';
import '../../blocks/math/blocks';
import '../../blocks/message/blocks';
import '../../blocks/ultrasonic_sensor/blocks';
import '../../blocks/motors/blocks';
import '../../blocks/analogsensor/blocks';
import '../../blocks/rfid/blocks';
import '../../blocks/servo/blocks';
import '../../blocks/temperature/blocks';
import '../../blocks/text/blocks';
import '../../blocks/time/blocks';
import '../../blocks/variables/blocks';

import '../../blocks/thermistor/blocks';
import '../../blocks/passivebuzzer/blocks';
import '../../blocks/steppermotor/blocks';
import '../../blocks/digit4display/blocks';
import '../../blocks/joystick/blocks';