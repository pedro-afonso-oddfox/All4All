@REM Maven Wrapper script for Windows
@IF "%__MVNW_ARG0_NAME__%"=="" (SET "MVN_CMD=%~dp0.mvn\wrapper\maven-wrapper.jar") ELSE (SET "MVN_CMD=%__MVNW_ARG0_NAME__%")
@SET WRAPPER_JAR="%~dp0.mvn\wrapper\maven-wrapper.jar"
@SET WRAPPER_LAUNCHER=org.apache.maven.wrapper.MavenWrapperMain

@IF "%JAVA_HOME%"=="" (
  SET JAVA_EXECUTABLE=java.exe
) ELSE (
  SET JAVA_EXECUTABLE=%JAVA_HOME%\bin\java.exe
)

@"%JAVA_EXECUTABLE%" -classpath %WRAPPER_JAR% %WRAPPER_LAUNCHER% %*
