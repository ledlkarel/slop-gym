const { withXcodeProject } = require('expo/config-plugins');

// Keep the widget and the app's ActivityKit bridge outside Expo's generated ios/.
module.exports = config => withXcodeProject(config, config => {
  const project = config.modResults;
  const { uuid: app, firstTarget } = project.getFirstTarget();
  const objects = project.hash.project.objects;
  const name = 'WorkoutWidget';
  let widget = project.pbxTargetByName(name) ?? project.pbxTargetByName(`"${name}"`);
  if (!widget) {
    objects.PBXContainerItemProxy ??= {};
    objects.PBXTargetDependency ??= {};
    const target = project.addTarget(name, 'app_extension');
    widget = target.pbxNativeTarget;
    // Embed before Expo's bundle and CocoaPods scripts to avoid a build cycle.
    const phases = firstTarget.buildPhases;
    const embed = phases.pop();
    phases.splice(phases.findIndex(phase => phase.comment === 'Resources') + 1, 0, embed);
    project.addBuildPhase([], 'PBXSourcesBuildPhase', 'Sources', target.uuid);
    const group = project.addPbxGroup([], 'WorkoutActivity', '../native');
    project.addToPbxGroup(group.uuid, project.getFirstProject().firstProject.mainGroup);
    project.addSourceFile('WorkoutActivity.swift', { target: app }, group.uuid);
    project.addSourceFile('WorkoutBridge.m', { target: app }, group.uuid);
    project.addSourceFile('WorkoutWidget.swift', { target: target.uuid }, group.uuid);
    const shared = project.addSourceFile('WorkoutAttributes.swift', { target: app }, group.uuid);
    const ref = { ...shared, uuid: project.generateUuid(), target: target.uuid };
    project.addToPbxBuildFileSection(ref);
    project.addToPbxSourcesBuildPhase(ref);
  }
  if (!project.hasFile('RestChime.swift')) {
    const group = project.findPBXGroupKey({ name: 'WorkoutActivity' });
    project.addSourceFile('RestChime.swift', { target: app }, group);
    // node-xcode otherwise serializes absent file types as the literal "undefined".
    for (const file of Object.values(objects.PBXFileReference)) {
      if (typeof file === 'object') {
        for (const key of Object.keys(file)) if (file[key] === undefined) delete file[key];
      }
    }
  }

  const configurations = target => objects.XCConfigurationList[target.buildConfigurationList]
    .buildConfigurations.map(({ value }) => objects.XCBuildConfiguration[value]);
  const appConfigs = configurations(firstTarget);
  for (const build of configurations(widget)) {
    const host = appConfigs.find(c => c.name === build.name).buildSettings;
    Object.assign(build.buildSettings, {
      APPLICATION_EXTENSION_API_ONLY: 'YES',
      CODE_SIGN_STYLE: 'Automatic',
      CURRENT_PROJECT_VERSION: config.ios.buildNumber,
      GENERATE_INFOPLIST_FILE: 'YES',
      INFOPLIST_FILE: '"../native/WorkoutWidget-Info.plist"',
      IPHONEOS_DEPLOYMENT_TARGET: host.IPHONEOS_DEPLOYMENT_TARGET,
      MARKETING_VERSION: config.version,
      PRODUCT_BUNDLE_IDENTIFIER: `${config.ios.bundleIdentifier}.workout`,
      SWIFT_VERSION: '5.0',
      TARGETED_DEVICE_FAMILY: '1',
    });
    if (host.DEVELOPMENT_TEAM) build.buildSettings.DEVELOPMENT_TEAM = host.DEVELOPMENT_TEAM;
  }
  return config;
});
