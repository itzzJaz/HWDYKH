export const CarConfigs = {
  sprint: {
    name: 'Sprint',
    color: 0x1781c2,
    mass: 1250,
    torqueCurve: [[1000,210],[2000,300],[3000,350],[4000,390],[5000,410],[6000,420],[7000,400]],
    dragCoeff: 0.30,
    wheelRadius: 0.33,
    maxSpeed: 82, // m/s ~295 km/h
  },
  muscle: {
    name: 'Muscle',
    color: 0x8c1c13,
    mass: 1500,
    torqueCurve: [[800,300],[1500,380],[2500,430],[3500,470],[4500,500],[5200,480]],
    dragCoeff: 0.36,
    wheelRadius: 0.36,
    maxSpeed: 75,
  },
  hyper: {
    name: 'Hyper',
    color: 0x10c25f,
    mass: 1100,
    torqueCurve: [[1500,320],[2500,400],[3500,470],[4500,520],[5500,560],[6500,600],[7500,610]],
    dragCoeff: 0.28,
    wheelRadius: 0.34,
    maxSpeed: 95,
  }
};

export function listCarOptions() {
  return Object.entries(CarConfigs).map(([key, cfg]) => ({ key, ...cfg }));
}
