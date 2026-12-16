import getEnergyProperties from "./getEnergyProperties";


export default function getWeaponAugments(item) {
  const { weaponAugments } = CONFIG.A5E;

  return item.system.weaponAugments
    .map((property) => {
      switch (property) {
        case "energy":
          return getEnergyProperties(item);
        default:
          return _loc(weaponAugments[property]) ?? null;
      }
    })
    .filter(Boolean);
}
