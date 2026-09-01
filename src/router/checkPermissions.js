import { isArray } from "lodash";

export default function (permissionNeeded, ufNeeded, permissions, clientUf) {
  const isValidUf = () => !ufNeeded || ufNeeded === clientUf;

  if ((permissions.includes("ADMIN") && isValidUf()) || !permissionNeeded)
    return true;

  permissionNeeded = isArray(permissionNeeded)
    ? permissionNeeded
    : [permissionNeeded];

  if (permissionNeeded.length === 0 && isValidUf()) return true;

  return (
    isValidUf() &&
    permissionNeeded.some((permission) => permissions.includes(permission))
  );
}
