package com.eatinghalal;

import static io.cucumber.junit.platform.engine.Constants.GLUE_PROPERTY_NAME;

import org.junit.platform.suite.api.ConfigurationParameter;
import org.junit.platform.suite.api.IncludeEngines;
import org.junit.platform.suite.api.SelectClasspathResource;
import org.junit.platform.suite.api.Suite;

@ConfigurationParameter(
    key = "cucumber.plugin",
    value =
        "pretty,html:target/cucumber-persistent-report.html,json:target/cucumber-persistent-report.json")
@Suite
@IncludeEngines("cucumber")
@SelectClasspathResource("persistent-features")
@ConfigurationParameter(key = GLUE_PROPERTY_NAME, value = "com.eatinghalal.persistentsteps")
public class PersistentDatabaseCucumberIT {}
