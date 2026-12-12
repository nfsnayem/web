declare module 'bangladesh-districts-upazilas' {
  export interface DivisionItem {
    id: number;
    name: string;
    banglaName: string;
  }

  export interface DistrictItem {
    id: number;
    name: string;
    banglaName: string;
    divisionId: number;
    division: string;
  }

  export interface UpazilaItem {
    id: number;
    name: string;
    banglaName: string;
    districtId: number;
    district: string;
    divisionId: number;
    division: string;
  }

  export function getAllDivisions(): DivisionItem[];
  export function getDivisionByName(name: string): DivisionItem | undefined;
  export function getDivisionById(id: number): DivisionItem | undefined;

  export function getAllDistricts(): DistrictItem[];
  export function getDistrictByName(name: string): DistrictItem | undefined;
  export function getDistrictByBanglaName(banglaName: string): DistrictItem | undefined;
  export function getDistrictsByDivision(divisionName: string): DistrictItem[];
  export function getDistrictById(id: number): DistrictItem | undefined;

  export function getAllUpazilas(): UpazilaItem[];
  export function getUpazilasByDistrict(districtName: string): UpazilaItem[];
  export function getUpazilaByName(name: string): UpazilaItem | undefined;
  export function getUpazilaByBanglaName(banglaName: string): UpazilaItem | undefined;
  export function getUpazilaById(id: number): UpazilaItem | undefined;

  export function searchDistricts(query: string): DistrictItem[];
  export function searchUpazilas(query: string): UpazilaItem[];
  export function isValidDistrict(name: string): boolean;
  export function isValidUpazila(name: string): boolean;
}
