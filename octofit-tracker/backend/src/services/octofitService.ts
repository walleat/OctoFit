import { Activity, Team, User, Workout } from '../models/index.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function activityError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function activityFocus(type: string) {
  const normalizedType = type.toLowerCase();
  if (['run', 'cycle', 'cycling', 'walk'].includes(normalizedType)) return 'endurance';
  if (normalizedType === 'strength') return 'strength';
  if (['yoga', 'stretch', 'mobility'].includes(normalizedType)) return 'mobility';
  return normalizedType;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) {
    throw activityError('Activity details are required', 400);
  }

  const { userId, teamId, type, minutes } = input;
  if (
    typeof userId !== 'string' ||
    !/^[a-f\d]{24}$/i.test(userId) ||
    typeof teamId !== 'string' ||
    !/^[a-f\d]{24}$/i.test(teamId) ||
    typeof type !== 'string' ||
    type.trim().length === 0 ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes <= 0
  ) {
    throw activityError('Valid userId, teamId, type, and positive minutes are required', 400);
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) {
    throw activityError('The specified user or team does not exist', 404);
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) {
    throw activityError('Team details are required', 400);
  }

  const { name, mascot } = input;
  const members = input.members ?? [];
  if (
    typeof name !== 'string' ||
    name.trim().length === 0 ||
    typeof mascot !== 'string' ||
    mascot.trim().length === 0 ||
    !Array.isArray(members) ||
    members.some((member) => typeof member !== 'string' || !/^[a-f\d]{24}$/i.test(member))
  ) {
    throw activityError('A team name, mascot, and valid member IDs are required', 400);
  }

  const existingMembers = await User.find({ _id: { $in: members } }).select('_id').lean();
  if (existingMembers.length !== members.length) {
    throw activityError('One or more team members do not exist', 404);
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members });
}

export async function getLeaderboard() {
  const teams = await Team.aggregate([
    {
      $lookup: {
        from: Activity.collection.name,
        localField: '_id',
        foreignField: 'team',
        as: 'activities',
      },
    },
    {
      $project: {
        teamName: '$name',
        totalPoints: { $sum: '$activities.points' },
      },
    },
    { $sort: { totalPoints: -1, teamName: 1 } },
  ]);

  return teams.map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.toLowerCase() });
  if (!user) {
    throw activityError('No user found for the specified email', 404);
  }

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 });
  const goalFocus = user.fitnessGoal.trim().toLowerCase();
  const recentFocus = recentActivity ? activityFocus(recentActivity.type) : undefined;
  const workouts = await Workout.find().lean();
  const orderedWorkouts = workouts
    .filter((workout) => {
      const focus = workout.focus.trim().toLowerCase();
      return focus === goalFocus || focus === recentFocus;
    })
    .sort((left, right) => {
      const leftFocus = left.focus.trim().toLowerCase();
      const rightFocus = right.focus.trim().toLowerCase();
      const leftMatchesGoal = leftFocus === goalFocus;
      const rightMatchesGoal = rightFocus === goalFocus;
      return Number(rightMatchesGoal) - Number(leftMatchesGoal);
    });

  return orderedWorkouts.map((workout) => ({
    ...workout,
    reason: recentActivity
      ? `Recommended for your ${goalFocus} goal and recent ${recentActivity.type} activity.`
      : `Recommended for your ${goalFocus} fitness goal.`,
  }));
}

export { User };
