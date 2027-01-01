/**
 * js/physics.js - Pinewood Derby Live CoG Physics & Weight Engine
 * Stealth Rail-Wedge CAD Designer
 */
window.Derby = window.Derby || {};

Derby.Physics = (function () {
  'use strict';

  const CONSTANTS = {
    MAX_MASS_OZ: 5.000,
    TARGET_MASS_OZ: 5.000,
    WHEELBASE_IN: 4.375,
    REAR_AXLE_X: 0.875,
    FRONT_AXLE_X: 5.250,
    BAY1_X: 0.4375,
    BAY2_X: 1.3125,
    BAY3_X: 1.875,
    PUTTY_X: 2.000,
    BODY_CENTROID_X: 2.976,
    CYLINDER_WEIGHT_OZ: 0.500,
    TARGET_COG_X: 1.500,
    TARGET_DELTA_REAR: 0.625,
    GRAMS_PER_OZ: 28.349523125,
    DESIGN_SPECS: {
      wedge: {
        bayCenterY: 0.280,
        minWallClearance: 0.0925,
        frontalAreaSqIn: 0.984,
        bodyCentroidX: 2.976
      },
      coupe: {
        bayCenterY: 0.3125,
        minWallClearance: 0.125,
        frontalAreaSqIn: 1.281,
        bodyCentroidX: 2.860
      },
      roadster: {
        bayCenterY: 0.3125,
        minWallClearance: 0.125,
        cockpitFloorHeight: 0.440,
        frontalAreaSqIn: 1.780,
        bodyCentroidX: 2.750
      }
    }
  };

  /**
   * Calculates vehicle mass summation, moment integration, CoG, and stability classification.
   * @param {Object} params - Component weights and quantities.
   * @returns {Object} Comprehensive mass and stability metrics.
   */
  function calculate(params) {
    params = params || {};
    const woodMass = typeof params.woodMass === 'number' ? params.woodMass : 0.650;
    const wheelsMass = typeof params.wheelsMass === 'number' ? params.wheelsMass : 0.550;
    const puttyMass = typeof params.puttyMass === 'number' ? params.puttyMass : 0.300;
    const puttyX = typeof params.puttyX === 'number' ? params.puttyX : CONSTANTS.PUTTY_X;
    const bay3Mass = typeof params.bay3Mass === 'number' ? params.bay3Mass : 0;
    const bodyCentroidX = typeof params.bodyCentroidX === 'number' ? params.bodyCentroidX : CONSTANTS.BODY_CENTROID_X;

    let bay1Mass = 0;
    if (typeof params.bay1Mass === 'number') {
      bay1Mass = params.bay1Mass;
    } else if (typeof params.bay1Count === 'number') {
      bay1Mass = params.bay1Count * CONSTANTS.CYLINDER_WEIGHT_OZ;
    } else {
      bay1Mass = 1.500;
    }

    let bay2Mass = 0;
    if (typeof params.bay2Mass === 'number') {
      bay2Mass = params.bay2Mass;
    } else if (typeof params.bay2Count === 'number') {
      bay2Mass = params.bay2Count * CONSTANTS.CYLINDER_WEIGHT_OZ;
    } else {
      bay2Mass = 2.000;
    }

    // Component moments around rear end (X = 0)
    const mBody = woodMass * bodyCentroidX;
    const mWheelsRear = (wheelsMass / 2) * CONSTANTS.REAR_AXLE_X;
    const mWheelsFront = (wheelsMass / 2) * CONSTANTS.FRONT_AXLE_X;
    const mBay1 = bay1Mass * CONSTANTS.BAY1_X;
    const mBay2 = bay2Mass * CONSTANTS.BAY2_X;
    const mBay3 = bay3Mass * CONSTANTS.BAY3_X;
    const mPutty = puttyMass * puttyX;

    const totalMass = woodMass + wheelsMass + bay1Mass + bay2Mass + bay3Mass + puttyMass;
    const totalMoment = mBody + mWheelsRear + mWheelsFront + mBay1 + mBay2 + mBay3 + mPutty;
    const cogX = totalMass > 0 ? totalMoment / totalMass : 0;
    const deltaRear = cogX - CONSTANTS.REAR_AXLE_X;
    const massGrams = totalMass * CONSTANTS.GRAMS_PER_OZ;

    // Classification & alert logic
    let status = 'optimal';
    let statusText = `Optimal Championship Balance (5.00 oz, CoG +${deltaRear.toFixed(3)}")`;
    let recommendation = `Maximum gravitational potential energy with optimal dynamic stability. CoG is safely ${deltaRear.toFixed(3)}" ahead of rear axle.`;

    if (totalMass > 5.0001) {
      status = 'overweight';
      statusText = 'OVERWEIGHT WARNING: Disqualified (>5.00 oz)';
      recommendation = 'Vehicle exceeds the official BSA 5.000 oz limit! Remove putty or reduce tungsten ballast immediately.';
    } else if (totalMass < 4.980) {
      status = 'underweight';
      statusText = 'UNDERWEIGHT: Add Tuning Putty';
      recommendation = `Vehicle is ${totalMass.toFixed(2)} oz. Add ${(5.000 - totalMass).toFixed(2)} oz of tungsten putty to maximize momentum.`;
    } else if (deltaRear < 0.500) {
      status = 'unstable';
      statusText = 'UNSTABLE: Death Wiggle Hazard (<0.50")';
      recommendation = 'CoG is too close to rear axle! Front wheels will lose track contact, causing speed wobble or lane jumping.';
    } else if (deltaRear > 0.850) {
      status = 'sluggish';
      statusText = 'SLUGGISH: CoG Too Forward (>0.85")';
      recommendation = 'CoG is too far forward. Vehicle is dynamically stable but will forfeit top speed due to excessive front wheel friction.';
    }

    return {
      totalMass: Math.round(totalMass * 1000) / 1000,
      totalMassGrams: Math.round(massGrams * 100) / 100,
      cogX: Math.round(cogX * 1000) / 1000,
      deltaRear: Math.round(deltaRear * 1000) / 1000,
      status: status,
      statusText: statusText,
      recommendation: recommendation,
      isBalanced: status === 'optimal',
      breakdown: {
        wood: { mass: woodMass, x: bodyCentroidX, moment: mBody },
        wheelsRear: { mass: wheelsMass / 2, x: CONSTANTS.REAR_AXLE_X, moment: mWheelsRear },
        wheelsFront: { mass: wheelsMass / 2, x: CONSTANTS.FRONT_AXLE_X, moment: mWheelsFront },
        bay1: { mass: bay1Mass, x: CONSTANTS.BAY1_X, moment: mBay1 },
        bay2: { mass: bay2Mass, x: CONSTANTS.BAY2_X, moment: mBay2 },
        bay3: { mass: bay3Mass, x: CONSTANTS.BAY3_X, moment: mBay3 },
        putty: { mass: puttyMass, x: puttyX, moment: mPutty }
      }
    };
  }

  return {
    CONSTANTS: CONSTANTS,
    calculate: calculate
  };
})();
