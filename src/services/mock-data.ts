import {
  BuildingMap,
  FleetState,
  TaskState,
  DoorState,
  LiftState,
  WorkcellItem,
  Alert,
  MutexGroup,
  TaskLogEntry,
} from '../types/rmf';

export const EMPTY_BUILDING_MAP: BuildingMap = {
  name: '',
  levels: [],
  lifts: [],
};

export const INITIAL_BUILDING_MAP: BuildingMap = EMPTY_BUILDING_MAP;
export const INITIAL_FLEETS: FleetState[] = [];
export const INITIAL_TASKS: TaskState[] = [];
export const INITIAL_DOOR_STATES: Record<string, DoorState> = {};
export const INITIAL_LIFT_STATES: Record<string, LiftState> = {};
export const INITIAL_WORKCELLS: WorkcellItem[] = [];
export const INITIAL_ALERTS: Alert[] = [];
export const INITIAL_MUTEX_GROUPS: MutexGroup[] = [];
export const SAMPLE_TASK_LOGS: Record<string, TaskLogEntry[]> = {};
