const { withAppDelegate, withInfoPlist } = require('expo/config-plugins');

// SDK 54 still starts React Native in an unbound UIWindow. UIKit 27 requires
// the initial window to belong to a scene, including on single-window apps.
module.exports = function withIosScene(config) {
  withInfoPlist(config, mod => {
    mod.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [{
          UISceneConfigurationName: 'Default',
          UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
        }],
      },
    };
    return mod;
  });

  return withAppDelegate(config, mod => {
    const file = mod.modResults;
    if (file.contents.includes('class SceneDelegate:')) return mod;
    const startup = /    window = UIWindow\(frame: UIScreen\.main\.bounds\)[\s\S]*?launchOptions: launchOptions\)/;
    if (file.language !== 'swift' || !startup.test(file.contents)) {
      throw new Error('Review the Expo AppDelegate template before applying withIosScene');
    }
    file.contents = file.contents
      .replace(startup, '    self.startupOptions = launchOptions')
      .replace('var window: UIWindow?', 'var window: UIWindow?\n  var startupOptions: [UIApplication.LaunchOptionsKey: Any]?');
    file.contents += `

@MainActor
final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
             options connection: UIScene.ConnectionOptions) {
    guard let scene = scene as? UIWindowScene,
          let app = UIApplication.shared.delegate as? AppDelegate,
          let factory = app.reactNativeFactory else { return }

    let window = UIWindow(windowScene: scene)
    self.window = window
    app.window = window
    var options = app.startupOptions ?? [:]
    app.startupOptions = nil
    if let url = connection.urlContexts.first?.url {
      options[.url] = url
    }
    if let activity = connection.userActivities.first {
      options[.userActivityDictionary] = [UIApplication.LaunchOptionsKey.userActivityType: activity.activityType,
                                          "UIApplicationLaunchOptionsUserActivityKey": activity]
    }
    if let response = connection.notificationResponse {
      options[.remoteNotification] = response.notification.request.content.userInfo
    }
    factory.startReactNative(withModuleName: "main", in: window, launchOptions: options)
  }

  func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
    guard let app = UIApplication.shared.delegate as? AppDelegate else { return }
    for context in contexts {
      _ = app.application(.shared, open: context.url, options: [.openInPlace: context.options.openInPlace])
    }
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    guard let app = UIApplication.shared.delegate as? AppDelegate else { return }
    _ = app.application(.shared, continue: userActivity, restorationHandler: { _ in })
  }
}
`;
    return mod;
  });
};
